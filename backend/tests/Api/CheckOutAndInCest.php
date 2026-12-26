<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\models\Handover;
use app\models\Motorcycle;
use app\models\Rental;
use app\tests\Support\ApiTester;
use Codeception\Attribute\Examples;
use Codeception\Example;
use PHPUnit\Framework\Assert;

/**
 * MR-1002 costs 24.00 a day and has 12180 km on the clock after its demo rental.
 */
final class CheckOutAndInCest
{
    private const LAST_READING = 12180;

    public function _before(ApiTester $I): void
    {
        $I->haveDemoData();
        $I->amSignedInAs('marco');
        Assert::assertSame(self::LAST_READING, $I->motorcycle('MR-1002')->odometer_km);
    }

    public function aRentalFromStartToFinish(ApiTester $I): void
    {
        $id = $this->rental($I, 0, 3);

        $I->call('POST /rentals/{id}/check-out', ['id' => $id], [
            'odometer_km' => self::LAST_READING + 5, 'fuel_percent' => 100, 'notes' => ' Helmet included. ',
        ]);
        $rental = $I->seeAnswer(200);
        Assert::assertSame('active', $rental['status']);
        Assert::assertSame(['check_in'], $rental['allowed_actions']);
        Assert::assertSame('Marco Reyes', $rental['check_out']['recorded_by']['name']);
        Assert::assertSame('Helmet included.', $rental['check_out']['notes']);
        Assert::assertNull($rental['check_in']);

        $I->amOnDay(3);
        $I->amSignedInAs('lena');
        $I->call('POST /rentals/{id}/check-in', ['id' => $id], ['odometer_km' => self::LAST_READING + 250, 'fuel_percent' => 40]);
        $rental = $I->seeAnswer(200);
        Assert::assertSame('completed', $rental['status']);
        Assert::assertSame([], $rental['allowed_actions']);
        Assert::assertSame('Lena Cruz', $rental['check_in']['recorded_by']['name']);
        Assert::assertSame(0, $rental['late_days']);
        Assert::assertSame('72.00', $rental['total_amount']);
        Assert::assertSame(self::LAST_READING + 250, $I->motorcycle('MR-1002')->odometer_km);
    }

    public function lateDaysCostTheSameDailyRate(ApiTester $I): void
    {
        $id = $this->rental($I, 0, 3);
        $this->checkOut($I, $id);
        // A new price in the meantime must not matter.
        Motorcycle::updateAll(['daily_rate' => '99.00'], ['plate_number' => 'MR-1002']);

        $I->amOnDay(5);
        $I->call('GET /rentals/{id}', ['id' => $id]);
        $this->seeLatePrice($I->seeAnswer(200), isOverdue: true);

        $this->checkIn($I, $id);
        $this->seeLatePrice($I->seeAnswer(200), isOverdue: false);

        // The price is final: it doesn't keep counting.
        $I->amOnDay(6);
        $I->call('GET /rentals/{id}', ['id' => $id]);
        $this->seeLatePrice($I->seeAnswer(200), isOverdue: false);
    }

    public function comingBackEarlyCostsTheSame(ApiTester $I): void
    {
        $id = $this->rental($I, 0, 3);
        $this->checkOut($I, $id);

        $I->amOnDay(1);
        $this->checkIn($I, $id);

        $rental = $I->seeAnswer(200);
        Assert::assertSame([0, '72.00'], [$rental['late_days'], $rental['total_amount']]);
    }

    /** The rental runs from day 2 to day 4. */
    #[Examples(1, false)]
    #[Examples(2, true)]
    #[Examples(3, true)]
    #[Examples(4, false)]
    public function checkOutIsOnlyPossibleDuringTheRental(ApiTester $I, Example $example): void
    {
        $id = $this->rental($I, 2, 4);
        $I->amOnDay($example[0]);

        $I->call('GET /rentals/{id}', ['id' => $id]);
        Assert::assertSame($example[1], in_array('check_out', $I->seeAnswer(200)['allowed_actions'], true));

        $this->checkOut($I, $id);
        if ($example[1]) {
            $I->seeAnswer(200);
        } else {
            $I->seeError(409, 'outside_rental_dates');
        }
    }

    public function aMotorcycleThatIsStillOutCannotLeaveAgain(ApiTester $I): void
    {
        // MR-4001 is due back today, so it can be booked from today, but it isn't here yet.
        $rental = $I->book('MR-4001', 0, 2, ['client_id' => $I->person('daniel')->id]);
        $this->checkOut($I, $rental['id']);
        $I->seeError(409, 'motorcycle_still_out');

        $this->checkIn($I, Rental::findOne(['motorcycle_id' => $rental['motorcycle']['id'], 'status' => 'active'])->id);
        $I->seeAnswer(200);
        $this->checkOut($I, $rental['id']);
        $I->seeAnswer(200);
    }

    public function aMotorcycleInMaintenanceCannotLeave(ApiTester $I): void
    {
        $id = $this->rental($I, 0, 1);
        Motorcycle::updateAll(['status' => Motorcycle::STATUS_MAINTENANCE], ['plate_number' => 'MR-1002']);

        $this->checkOut($I, $id);

        $I->seeError(409, 'motorcycle_not_in_service');
    }

    public function theOdometerCannotGoDown(ApiTester $I): void
    {
        $id = $this->rental($I, 0, 1);
        $I->call('POST /rentals/{id}/check-out', ['id' => $id], ['odometer_km' => self::LAST_READING - 1, 'fuel_percent' => 100]);
        $I->seeError(422, 'validation_failed', 'odometer_km');
        Assert::assertSame('reserved', Rental::findOne($id)->status, 'Nothing changed.');
        Assert::assertFalse(Handover::find()->where(['rental_id' => $id])->exists(), 'Nothing was recorded.');

        $this->checkOut($I, $id);
        $I->seeAnswer(200);
        $I->call('POST /rentals/{id}/check-in', ['id' => $id], ['odometer_km' => self::LAST_READING - 1, 'fuel_percent' => 100]);
        $I->seeError(422, 'validation_failed', 'odometer_km');
    }

    #[Examples(['odometer_km' => null, 'fuel_percent' => null], ['odometer_km', 'fuel_percent'])]
    #[Examples(['odometer_km' => 'many'], ['odometer_km'])]
    #[Examples(['odometer_km' => 12500.5], ['odometer_km'])]
    #[Examples(['odometer_km' => [12500]], ['odometer_km'])]
    #[Examples(['fuel_percent' => 101], ['fuel_percent'])]
    #[Examples(['fuel_percent' => true], ['fuel_percent'])]
    #[Examples(['notes' => ['x']], ['notes'])]
    public function wrongReadingsAreExplained(ApiTester $I, Example $example): void
    {
        $id = $this->rental($I, 0, 1);

        $I->call('POST /rentals/{id}/check-out', ['id' => $id], ['odometer_km' => 12500, 'fuel_percent' => 100, ...$example[0]]);

        $I->seeError(422, 'validation_failed', ...$example[1]);
    }

    public function nobodyCanPretendToBeSomeoneElse(ApiTester $I): void
    {
        $id = $this->rental($I, 0, 1);

        $I->call('POST /rentals/{id}/check-out', ['id' => $id], [
            'odometer_km' => 12500, 'fuel_percent' => 100,
            'recorded_by' => $I->person('lena')->id, 'recorded_at' => '2020-01-01 00:00:00', 'type' => 'check_in', 'rental_id' => 1,
        ]);

        $checkOut = $I->seeAnswer(200)['check_out'];
        Assert::assertSame('Marco Reyes', $checkOut['recorded_by']['name']);
        Assert::assertStringStartsWith(ApiTester::TODAY, $checkOut['recorded_at']);
    }

    /** Only two steps forward exist, plus cancelling a reservation. Everything else is refused. */
    #[Examples('reserved', 'check-in')]
    #[Examples('active', 'check-out')]
    #[Examples('active', 'cancel')]
    #[Examples('completed', 'check-out')]
    #[Examples('completed', 'check-in')]
    #[Examples('completed', 'cancel')]
    #[Examples('cancelled', 'check-out')]
    #[Examples('cancelled', 'check-in')]
    #[Examples('cancelled', 'cancel')]
    public function everyOtherStatusChangeIsRefused(ApiTester $I, Example $example): void
    {
        [$status, $action] = [$example[0], $example[1]];
        $id = Rental::findOne(['status' => $status])->id;

        $I->call("POST /rentals/{id}/$action", ['id' => $id], ['odometer_km' => 3_000_000, 'fuel_percent' => 100]);

        $I->seeError(409, 'rental_status_conflict');
        Assert::assertSame($status, Rental::findOne($id)->status);
    }

    private function rental(ApiTester $I, int $from, int $to): int
    {
        return $I->book('MR-1002', $from, $to, ['client_id' => $I->person('daniel')->id])['id'];
    }

    private function checkOut(ApiTester $I, int $id): void
    {
        $I->call('POST /rentals/{id}/check-out', ['id' => $id], ['odometer_km' => 20000, 'fuel_percent' => 100]);
    }

    private function checkIn(ApiTester $I, int $id): void
    {
        $I->call('POST /rentals/{id}/check-in', ['id' => $id], ['odometer_km' => 20000, 'fuel_percent' => 100]);
    }

    /** Three days booked and two days late, at 24.00 a day. */
    private function seeLatePrice(array $rental, bool $isOverdue): void
    {
        Assert::assertSame($isOverdue, $rental['is_overdue']);
        Assert::assertSame(2, $rental['late_days']);
        Assert::assertSame('72.00', $rental['base_amount']);
        Assert::assertSame('48.00', $rental['late_amount']);
        Assert::assertSame('120.00', $rental['total_amount']);
    }
}
