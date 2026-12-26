<?php

declare(strict_types=1);

namespace app\seeds;

use app\components\Clock;
use app\models\Handover;
use app\models\Motorcycle;
use app\models\Rental;
use app\models\User;
use DateTimeImmutable;
use RuntimeException;
use Yii;
use yii\db\ActiveRecord;

/**
 * Adds the demo people, motorcycles and rentals. All dates are counted from today, so the demo looks
 * current whenever it is loaded.
 */
final class DemoData
{
    public const PASSWORD = 'demo-1234';

    /** @var array<string, User> by email */
    private array $people = [];

    /** @var array<string, Motorcycle> by plate number */
    private array $motorcycles = [];

    public function __construct(private readonly Clock $clock)
    {
    }

    public function exists(): bool
    {
        return User::find()->exists() || Motorcycle::find()->exists();
    }

    public function load(): void
    {
        Yii::$app->db->transaction(function (): void {
            foreach (require __DIR__ . '/people.php' as $row) {
                $this->addPerson($row);
            }
            foreach (require __DIR__ . '/motorcycles.php' as $row) {
                $this->motorcycles[$row['plate_number']] = $this->save(new Motorcycle($row));
            }
            // Oldest first, so each motorcycle's odometer only ever goes up.
            $rentals = require __DIR__ . '/rentals.php';
            usort($rentals, static fn(array $a, array $b): int => $a['start'] <=> $b['start']);
            foreach ($rentals as $row) {
                $this->addRental($row);
            }
        });
    }

    public function clear(): void
    {
        $db = Yii::$app->db;
        $db->createCommand('SET FOREIGN_KEY_CHECKS = 0')->execute();
        try {
            foreach (['handover', 'rental', 'motorcycle', 'access_token', 'user'] as $table) {
                $db->createCommand()->truncateTable("{{%$table}}")->execute();
            }
        } finally {
            $db->createCommand('SET FOREIGN_KEY_CHECKS = 1')->execute();
        }
    }

    private function addPerson(array $row): void
    {
        $user = new User([
            'role' => $row['role'],
            'name' => $row['name'],
            'email' => $row['email'],
            'phone' => $row['phone'],
        ]);
        if ($row['signs_in']) {
            $user->password = self::PASSWORD;
        }
        $this->people[$row['email']] = $this->save($user);
    }

    private function addRental(array $row): void
    {
        $motorcycle = $this->motorcycles[$row['motorcycle']];
        $rental = new Rental([
            'motorcycle_id' => $motorcycle->id,
            'client_id' => $this->people[$row['client']]->id,
            'created_by' => $this->people[$row['booked_by']]->id,
            'status' => $row['status'],
            'start_date' => $this->day($row['start']),
            'end_date' => $this->day($row['end']),
            'daily_rate' => $motorcycle->daily_rate,
            'late_days' => max(0, ($row['returned'] ?? $row['end']) - $row['end']),
            'cancelled_at' => isset($row['cancelled']) ? $this->moment($row['cancelled'], '10:15') : null,
            'created_at' => $this->moment($row['booked'], '14:20'),
        ]);
        $rental->total_amount = $row['status'] === Rental::STATUS_CANCELLED
            ? '0.00'
            : Rental::price($rental->daily_rate, $rental->days() + $rental->late_days);
        $this->save($rental);

        if (!isset($row['agent'])) {
            return;
        }

        $agent = $this->people[$row['agent']];
        $this->addHandover($rental, $agent, Handover::TYPE_CHECK_OUT, $this->moment($row['start'], '09:30'), $motorcycle->odometer_km, 100, null);

        if (isset($row['returned'])) {
            $motorcycle->odometer_km += $row['km'];
            $this->addHandover(
                $rental,
                $agent,
                Handover::TYPE_CHECK_IN,
                $this->moment($row['returned'], '16:30'),
                $motorcycle->odometer_km,
                $row['fuel'],
                $row['notes'] ?? null,
            );
            $this->save($motorcycle);
        }
    }

    private function addHandover(Rental $rental, User $agent, string $type, string $at, int $odometer, int $fuel, ?string $notes): void
    {
        $this->save(new Handover([
            'rental_id' => $rental->id,
            'type' => $type,
            'recorded_by' => $agent->id,
            'recorded_at' => $at,
            'odometer_km' => $odometer,
            'fuel_percent' => $fuel,
            'notes' => $notes,
        ]));
    }

    /** The shop's date a number of days from today. */
    private function day(int $offset): string
    {
        return new DateTimeImmutable($this->clock->today())->modify("$offset days")->format('Y-m-d');
    }

    /** The UTC value for a time on that day at the shop. Never later than now. */
    private function moment(int $offset, string $time): string
    {
        return min($this->clock->atShop($this->day($offset), $time), $this->clock->now())->format('Y-m-d H:i:s');
    }

    /**
     * @template T of ActiveRecord
     * @param T $record
     * @return T
     */
    private function save(ActiveRecord $record): ActiveRecord
    {
        if (!$record->save()) {
            throw new RuntimeException($record::class . ': ' . implode(' ', $record->getErrorSummary(true)));
        }

        return $record;
    }
}
