<?php

declare(strict_types=1);

namespace app\services;

use app\components\ApiException;
use app\components\Clock;
use app\models\Handover;
use app\models\Motorcycle;
use app\models\Rental;
use app\models\User;
use DateTimeImmutable;
use RuntimeException;
use Yii;
use yii\db\ActiveRecord;
use yii\db\Transaction;

/**
 * Every rental rule: booking, cancelling, check-out, check-in, retiring, and what a rental costs.
 *
 * Each change starts by locking the motorcycle's row. Changes to the rentals of one motorcycle therefore happen one
 * after the other, so two people can never book the same dates, even at the same moment.
 */
final class RentalService
{
    public const ACTION_CANCEL = 'cancel';
    public const ACTION_CHECK_OUT = 'check_out';
    public const ACTION_CHECK_IN = 'check_in';

    public function __construct(private readonly Clock $clock)
    {
    }

    /**
     * Reserves a motorcycle at its current daily rate.
     *
     * @param string|null $expectedTotal what the person was told it costs. If it costs something else, nothing is booked.
     */
    public function book(
        int $motorcycleId,
        int $clientId,
        string $from,
        string $to,
        User $bookedBy,
        ?string $expectedTotal = null,
    ): Rental {
        return $this->withLock($motorcycleId, function (Motorcycle $motorcycle) use ($clientId, $from, $to, $bookedBy, $expectedTotal): Rental {
            $this->requireInService($motorcycle);
            if ($this->isTaken($motorcycle, $from, $to)) {
                throw ApiException::rule('motorcycle_unavailable', 'This motorcycle is already taken on some of these dates.');
            }
            $total = Rental::price($motorcycle->daily_rate, Rental::daysBetween($from, $to));
            if ($expectedTotal !== null && bccomp($expectedTotal, $total, 2) !== 0) {
                throw ApiException::rule('price_changed', 'The price has just changed. Please check the new one before you book.');
            }

            $rental = new Rental([
                'motorcycle_id' => $motorcycle->id,
                'client_id' => $clientId,
                'created_by' => $bookedBy->id,
                'start_date' => $from,
                'end_date' => $to,
                'daily_rate' => $motorcycle->daily_rate,
                'total_amount' => $total,
            ]);
            $this->save($rental);
            // Loads what the database filled in, such as created_at.
            $rental->refresh();

            return $rental;
        });
    }

    /** Gives up a reservation, so the motorcycle is free again on those dates. */
    public function cancel(int $rentalId): Rental
    {
        return $this->change($rentalId, function (Rental $rental): void {
            $this->requireStatus($rental, Rental::STATUS_RESERVED, 'cancelled');

            $rental->status = Rental::STATUS_CANCELLED;
            $rental->cancelled_at = $this->now();
            $rental->total_amount = '0.00';
        });
    }

    /** The motorcycle leaves with the client. */
    public function checkOut(int $rentalId, Handover $handover, User $by): Rental
    {
        return $this->change($rentalId, function (Rental $rental, Motorcycle $motorcycle) use ($handover, $by): void {
            $this->requireStatus($rental, Rental::STATUS_RESERVED, 'checked out');
            $this->requireRentalDates($rental);
            $this->requireInService($motorcycle);
            $stillOut = Rental::findOne(['motorcycle_id' => $motorcycle->id, 'status' => Rental::STATUS_ACTIVE]);
            if ($stillOut !== null) {
                throw ApiException::rule(
                    'motorcycle_still_out',
                    "This motorcycle hasn't come back from rental $stillOut->reference yet. Check it in first.",
                );
            }

            $this->record($handover, Handover::TYPE_CHECK_OUT, $rental, $motorcycle, $by);
            $rental->status = Rental::STATUS_ACTIVE;
        });
    }

    /** The motorcycle comes back. This fixes the final price, with every late day at the same daily rate. */
    public function checkIn(int $rentalId, Handover $handover, User $by): Rental
    {
        return $this->change($rentalId, function (Rental $rental, Motorcycle $motorcycle) use ($handover, $by): void {
            $this->requireStatus($rental, Rental::STATUS_ACTIVE, 'checked in');

            $this->record($handover, Handover::TYPE_CHECK_IN, $rental, $motorcycle, $by);
            $rental->late_days = $this->lateDays($rental);
            $rental->total_amount = $this->totalAmount($rental);
            $rental->status = Rental::STATUS_COMPLETED;
        });
    }

    /**
     * Changes the details of a motorcycle. Nobody can book it at the same time, so a motorcycle that gets retired never
     * has rentals ahead of it.
     *
     * @param callable(Motorcycle): void $change fills in the new details and saves them
     */
    public function changeMotorcycle(int $motorcycleId, callable $change): Motorcycle
    {
        return $this->withLock($motorcycleId, function (Motorcycle $motorcycle) use ($change): Motorcycle {
            $change($motorcycle);
            $isRetired = $motorcycle->status === Motorcycle::STATUS_RETIRED;
            $rentals = Rental::find()->where(['motorcycle_id' => $motorcycle->id])->outOrUpcoming($this->clock->today());
            if ($isRetired && $rentals->exists()) {
                // This also undoes the change.
                throw ApiException::rule(
                    'motorcycle_in_use',
                    "This motorcycle is out or has upcoming reservations, so it can't be retired yet. "
                    . 'Put it in maintenance to stop new bookings.',
                );
            }

            return $motorcycle;
        });
    }

    /**
     * What this person can do with the rental right now. The frontend shows its buttons from this list.
     * @return string[]
     */
    public function allowedActions(Rental $rental, User $person): array
    {
        $actions = [];
        if ($rental->status === Rental::STATUS_RESERVED) {
            if ($person->isStaff() && $this->isWithinRentalDates($rental)) {
                $actions[] = self::ACTION_CHECK_OUT;
            }
            $actions[] = self::ACTION_CANCEL;
        }
        if ($rental->status === Rental::STATUS_ACTIVE && $person->isStaff()) {
            $actions[] = self::ACTION_CHECK_IN;
        }

        return $actions;
    }

    /** Can this motorcycle be rented on these dates? */
    public function isAvailable(Motorcycle $motorcycle, string $from, string $to): bool
    {
        return $motorcycle->status === Motorcycle::STATUS_IN_SERVICE && !$this->isTaken($motorcycle, $from, $to);
    }

    /**
     * When the motorcycle is taken, from today on. The "to" day itself is free again.
     * @return list<array{from: string, to: string}>
     */
    public function bookedRanges(Motorcycle $motorcycle): array
    {
        $today = $this->clock->today();
        $tomorrow = new DateTimeImmutable($today)->modify('+1 day')->format('Y-m-d');
        $rentals = Rental::find()
            ->where(['motorcycle_id' => $motorcycle->id])
            ->blocking($today, '9999-12-31', $today)
            ->orderBy('start_date')
            ->all();

        $ranges = [];
        foreach ($rentals as $rental) {
            $from = max($rental->start_date, $today);
            // An overdue motorcycle should be back already, but today it still isn't.
            $to = $this->isOverdue($rental) ? $tomorrow : $rental->end_date;
            $last = array_key_last($ranges);
            if ($last !== null && $from <= $ranges[$last]['to']) {
                // There is no free day between the two rentals, so together they are one period.
                $ranges[$last]['to'] = max($ranges[$last]['to'], $to);
            } else {
                $ranges[] = ['from' => $from, 'to' => $to];
            }
        }

        return $ranges;
    }

    /** Out, and due back before today. */
    public function isOverdue(Rental $rental): bool
    {
        return $rental->status === Rental::STATUS_ACTIVE && $rental->end_date < $this->clock->today();
    }

    /** Days past the end date. Counts up while the motorcycle is out, and stays the same after check-in. */
    public function lateDays(Rental $rental): int
    {
        return $this->isOverdue($rental)
            ? Rental::daysBetween($rental->end_date, $this->clock->today())
            : $rental->late_days;
    }

    /** The price as it stands now. Fixed at check-in, and zero once cancelled. */
    public function totalAmount(Rental $rental): string
    {
        return $this->isOverdue($rental)
            ? Rental::price($rental->daily_rate, $rental->days() + $this->lateDays($rental))
            : $rental->total_amount;
    }

    /**
     * Holds the motorcycle's row while something changes. Anyone else who wants to change the same motorcycle or its
     * rentals waits here until we are done. READ COMMITTED makes sure that they then see what we did.
     *
     * @template T
     * @param callable(Motorcycle): T $change
     * @return T
     */
    private function withLock(int $motorcycleId, callable $change): mixed
    {
        return Yii::$app->db->transaction(static function () use ($motorcycleId, $change): mixed {
            $motorcycle = Motorcycle::findBySql('SELECT * FROM {{%motorcycle}} WHERE [[id]] = :id FOR UPDATE', ['id' => $motorcycleId])
                ->one();
            if (!$motorcycle instanceof Motorcycle) {
                throw ApiException::invalid(['motorcycle_id' => ['This motorcycle was not found.']]);
            }

            return $change($motorcycle);
        }, Transaction::READ_COMMITTED);
    }

    /**
     * Changes a rental while its motorcycle is locked. The rental is read again after the lock, because someone else
     * may have just changed it.
     *
     * @param callable(Rental, Motorcycle): void $change
     */
    private function change(int $rentalId, callable $change): Rental
    {
        return $this->withLock($this->rental($rentalId)->motorcycle_id, function (Motorcycle $motorcycle) use ($rentalId, $change): Rental {
            $rental = $this->rental($rentalId);
            $change($rental, $motorcycle);
            $this->save($rental);

            return $rental;
        });
    }

    private function rental(int $id): Rental
    {
        return Rental::findOne($id) ?? throw new RuntimeException("Rental $id does not exist.");
    }

    private function requireInService(Motorcycle $motorcycle): void
    {
        if ($motorcycle->status !== Motorcycle::STATUS_IN_SERVICE) {
            $reason = $motorcycle->status === Motorcycle::STATUS_RETIRED ? 'retired' : 'in maintenance';
            throw ApiException::rule('motorcycle_not_in_service', "This motorcycle is $reason, so it can't be rented now.");
        }
    }

    private function requireStatus(Rental $rental, string $status, string $action): void
    {
        if ($rental->status !== $status) {
            throw ApiException::rule(
                'rental_status_conflict',
                "This rental is $rental->status, so it can't be $action.",
            );
        }
    }

    private function requireRentalDates(Rental $rental): void
    {
        if (!$this->isWithinRentalDates($rental)) {
            $message = $rental->start_date > $this->clock->today()
                ? 'This rental starts on ' . $this->readable($rental->start_date) . ". It can't be checked out before then."
                : 'This rental ended on ' . $this->readable($rental->end_date) . ". It can't be checked out any more.";
            throw ApiException::rule('outside_rental_dates', $message);
        }
    }

    /** From the start date until the end date. On the end date itself the motorcycle may belong to someone else. */
    private function isWithinRentalDates(Rental $rental): bool
    {
        $today = $this->clock->today();

        return $rental->start_date <= $today && $today < $rental->end_date;
    }

    private function isTaken(Motorcycle $motorcycle, string $from, string $to): bool
    {
        return Rental::find()
            ->where(['motorcycle_id' => $motorcycle->id])
            ->blocking($from, $to, $this->clock->today())
            ->exists();
    }

    /**
     * Writes down who handed the motorcycle over, with the odometer, fuel and notes. The motorcycle's own reading
     * follows, so if a reading was typed wrong, an admin can correct it there and work can go on.
     */
    private function record(Handover $handover, string $type, Rental $rental, Motorcycle $motorcycle, User $by): void
    {
        $handover->rental_id = $rental->id;
        $handover->type = $type;
        $handover->recorded_by = $by->id;
        $handover->recorded_at = $this->now();
        $handover->validate();
        if (!$handover->hasErrors('odometer_km') && $handover->odometer_km < $motorcycle->odometer_km) {
            $lastReading = number_format($motorcycle->odometer_km);
            $handover->addError('odometer_km', "The last reading was $lastReading km, and it can't go down.");
        }
        if ($handover->hasErrors()) {
            throw ApiException::invalid($handover->getErrors());
        }

        $handover->save(false);
        $motorcycle->updateAttributes(['odometer_km' => $handover->odometer_km]);
    }

    /** People's input was checked before this point, so a problem here is a mistake in the code. */
    private function save(ActiveRecord $record): void
    {
        if (!$record->save()) {
            throw new RuntimeException($record::class . ': ' . implode(' ', $record->getErrorSummary(true)));
        }
    }

    private function now(): string
    {
        return $this->clock->now()->format('Y-m-d H:i:s');
    }

    /** Such as "24 Dec 2026". */
    private function readable(string $date): string
    {
        return new DateTimeImmutable($date)->format('j M Y');
    }
}
