<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\models\Rental;
use app\tests\Support\ApiTester;
use Codeception\Attribute\Examples;
use Codeception\Example;
use PHPUnit\Framework\Assert;

final class MotorcycleAdminCest
{
    private const NEW_MOTORCYCLE = [
        'plate_number' => ' mr-1004 ', 'brand' => 'Honda', 'model' => 'ADV160', 'year' => 2026, 'category' => 'scooter',
        'engine_cc' => 157, 'daily_rate' => '28.5',
    ];

    public function _before(ApiTester $I): void
    {
        $I->haveDemoData();
        $I->amSignedInAs('admin');
    }

    public function aNewMotorcycleCanBeBookedStraightAway(ApiTester $I): void
    {
        $I->call('POST /motorcycles', body: self::NEW_MOTORCYCLE);
        $motorcycle = $I->seeAnswer(201);
        Assert::assertSame('MR-1004', $motorcycle['plate_number']);
        Assert::assertSame('28.50', $motorcycle['daily_rate']);
        Assert::assertSame(['in_service', 0, false], [$motorcycle['status'], $motorcycle['odometer_km'], $motorcycle['is_out']]);

        $I->amSignedInAs('daniel');
        Assert::assertSame('57.00', $I->book('MR-1004', 0, 2)['total_amount']);
    }

    public function itSaysWhatIsMissing(ApiTester $I): void
    {
        $I->call('POST /motorcycles');

        $I->seeError(422, 'validation_failed', 'plate_number', 'brand', 'model', 'year', 'category', 'engine_cc', 'daily_rate');
    }

    #[Examples('plate_number', 'mr-1001')]
    #[Examples('plate_number', '-1004')]
    #[Examples('plate_number', "MR\n1004")]
    #[Examples('plate_number', "\u{200B}")]
    #[Examples('brand', ['x'])]
    #[Examples('model', '   ')]
    #[Examples('year', 1949)]
    #[Examples('year', 2028)]
    #[Examples('category', 'boat')]
    #[Examples('category', true)]
    #[Examples('engine_cc', 48)]
    #[Examples('daily_rate', '0.00')]
    #[Examples('daily_rate', '12.345')]
    #[Examples('daily_rate', '-5')]
    #[Examples('daily_rate', '12345678')]
    #[Examples('daily_rate', true)]
    #[Examples('odometer_km', -1)]
    #[Examples('odometer_km', 1.5)]
    #[Examples('status', 'rented')]
    #[Examples('status', true)]
    #[Examples('image_url', 'javascript:alert(1)')]
    #[Examples('image_url', '//example.com/picture.png')]
    #[Examples('image_url', 'http://example.com/picture.png')]
    public function eachFieldIsChecked(ApiTester $I, Example $example): void
    {
        $I->call('POST /motorcycles', body: [...self::NEW_MOTORCYCLE, $example[0] => $example[1]]);

        $I->seeError(422, 'validation_failed', $example[0]);
    }

    public function onlyTheFieldsThatWereSentChange(ApiTester $I): void
    {
        $before = $this->look($I, 'MR-1002');

        $I->call('PATCH /motorcycles/{id}', ['id' => $before['id']], ['daily_rate' => '26.00', 'description' => ' New tyres. ', 'id' => 999]);

        $after = $I->seeAnswer(200);
        Assert::assertSame([...$before, 'daily_rate' => '26.00', 'description' => 'New tyres.'], $after);
    }

    #[Examples('plate_number')]
    #[Examples('brand')]
    #[Examples('year')]
    #[Examples('daily_rate')]
    #[Examples('odometer_km')]
    #[Examples('status')]
    public function theMainFieldsCannotBeEmptied(ApiTester $I, Example $example): void
    {
        $I->call('PATCH /motorcycles/{id}', ['id' => $I->motorcycle('MR-5002')->id], [$example[0] => null]);

        $I->seeError(422, 'validation_failed', $example[0]);
    }

    public function aNewPriceOnlyCountsForNewBookings(ApiTester $I): void
    {
        $motorcycle = $I->motorcycle('MR-6001');
        $rental = Rental::findOne(['motorcycle_id' => $motorcycle->id, 'status' => Rental::STATUS_RESERVED]);

        $I->call('PATCH /motorcycles/{id}', ['id' => $motorcycle->id], ['daily_rate' => '80.00']);
        $I->seeAnswer(200);

        $I->call('GET /rentals/{id}', ['id' => $rental->id]);
        Assert::assertSame('260.00', $I->seeAnswer(200)['total_amount'], '4 days at 65.00');
        $I->amSignedInAs('priya');
        Assert::assertSame('160.00', $I->book('MR-6001', 9, 11)['total_amount']);
    }

    public function evenTheHighestPriceFitsForAWholeYear(ApiTester $I): void
    {
        $I->call('POST /motorcycles', body: [...self::NEW_MOTORCYCLE, 'daily_rate' => '9999999.99']);
        $I->seeAnswer(201);

        $I->amSignedInAs('daniel');
        Assert::assertSame('3649999996.35', $I->book('MR-1004', 0, 365)['total_amount']);
    }

    /** Someone typed one digit too many at check-out, so the right reading at check-in would be refused. */
    public function anAdminCanCorrectAWrongReading(ApiTester $I): void
    {
        $motorcycle = $I->motorcycle('MR-1002');
        $rental = $I->book('MR-1002', 0, 1, ['client_id' => $I->person('daniel')->id]);
        $I->call('POST /rentals/{id}/check-out', ['id' => $rental['id']], ['odometer_km' => 121800, 'fuel_percent' => 100]);
        $I->seeAnswer(200);
        $I->call('POST /rentals/{id}/check-in', ['id' => $rental['id']], ['odometer_km' => 12300, 'fuel_percent' => 50]);
        $I->seeError(422, 'validation_failed', 'odometer_km');

        $I->call('PATCH /motorcycles/{id}', ['id' => $motorcycle->id], ['odometer_km' => 12180]);
        $I->seeAnswer(200);

        $I->call('POST /rentals/{id}/check-in', ['id' => $rental['id']], ['odometer_km' => 12300, 'fuel_percent' => 50]);
        $I->seeAnswer(200);
    }

    public function maintenanceStopsBookingsButNotTheWayBack(ApiTester $I): void
    {
        $motorcycle = $I->motorcycle('MR-2001');
        $I->call('PATCH /motorcycles/{id}', ['id' => $motorcycle->id], ['status' => 'maintenance']);
        $motorcycleNow = $I->seeAnswer(200);
        Assert::assertSame(['maintenance', true], [$motorcycleNow['status'], $motorcycleNow['is_out']]);

        $I->call('POST /rentals', body: [
            'motorcycle_id' => $motorcycle->id, 'client_id' => $I->person('daniel')->id,
            'start_date' => ApiTester::day(10), 'end_date' => ApiTester::day(12),
        ]);
        $I->seeError(409, 'motorcycle_not_in_service');

        $rental = Rental::findOne(['motorcycle_id' => $motorcycle->id, 'status' => Rental::STATUS_ACTIVE]);
        $I->call('POST /rentals/{id}/check-in', ['id' => $rental->id], ['odometer_km' => $motorcycle->odometer_km, 'fuel_percent' => 0]);
        Assert::assertSame('completed', $I->seeAnswer(200)['status']);
    }

    #[Examples('MR-2002', 'overdue')]
    #[Examples('MR-4001', 'out and due back today')]
    #[Examples('MR-2001', 'out')]
    #[Examples('MR-1003', 'reserved from today')]
    #[Examples('MR-6001', 'reserved for later')]
    public function aMotorcycleWithRentalsAheadCannotBeRetired(ApiTester $I, Example $example): void
    {
        $before = $this->look($I, $example[0]);

        $I->call('PATCH /motorcycles/{id}', ['id' => $before['id']], ['status' => 'retired', 'brand' => 'Sold']);

        $I->seeError(409, 'motorcycle_in_use');
        Assert::assertSame($before, $this->look($I, $example[0]), 'A refused change must leave nothing behind.');
    }

    public function aFreeMotorcycleCanBeRetiredAndBroughtBack(ApiTester $I): void
    {
        $id = $I->motorcycle('MR-1002')->id;
        $I->call('PATCH /motorcycles/{id}', ['id' => $id], ['status' => 'retired']);
        Assert::assertSame('retired', $I->seeAnswer(200)['status']);

        $I->amVisitor();
        $I->call('GET /motorcycles/{id}', ['id' => $id]);
        $I->seeError(404, 'not_found');

        $I->amSignedInAs('admin');
        $I->call('PATCH /motorcycles/{id}', ['id' => $id], ['status' => 'in_service']);
        $I->seeAnswer(200);
        $I->amSignedInAs('daniel');
        $I->book('MR-1002', 1, 2);
    }

    /** MR-1003 is reserved from day 0 to day 2, and nobody comes. On day 2 it can't be checked out any more. */
    public function aReservationNobodyCollectedDoesNotCount(ApiTester $I): void
    {
        $id = $I->motorcycle('MR-1003')->id;

        $I->amOnDay(1);
        $I->call('PATCH /motorcycles/{id}', ['id' => $id], ['status' => 'retired']);
        $I->seeError(409, 'motorcycle_in_use');

        $I->amOnDay(2);
        $I->call('PATCH /motorcycles/{id}', ['id' => $id], ['status' => 'retired']);
        $I->seeAnswer(200);
    }

    public function anUnknownMotorcycleCannotChange(ApiTester $I): void
    {
        $I->call('PATCH /motorcycles/{id}', ['id' => 999999], ['brand' => 'Honda']);

        $I->seeError(404, 'not_found');
    }

    /** The motorcycle as an admin sees it, without its booked dates. */
    private function look(ApiTester $I, string $plateNumber): array
    {
        $I->call('GET /motorcycles/{id}', ['id' => $I->motorcycle($plateNumber)->id]);
        $motorcycle = $I->seeAnswer(200);
        unset($motorcycle['booked_ranges']);

        return $motorcycle;
    }
}
