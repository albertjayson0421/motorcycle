<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\models\Motorcycle;
use app\tests\Support\ApiTester;
use Codeception\Attribute\Examples;
use Codeception\Example;
use PHPUnit\Framework\Assert;

/**
 * MR-6001 (65.00 a day) is reserved from day 5 to day 9 in the demo data. MR-1002 (24.00 a day) is free.
 */
final class BookingCest
{
    public function _before(ApiTester $I): void
    {
        $I->haveDemoData();
        $I->amSignedInAs('daniel');
    }

    public function aClientBooksForThemselves(ApiTester $I): void
    {
        $rental = $I->book('MR-1002', 1, 4);

        Assert::assertMatchesRegularExpression('/^R-[2-9A-HJKMNP-Z]{6}$/', $rental['reference']);
        Assert::assertSame('reserved', $rental['status']);
        Assert::assertSame('Daniel Ong', $rental['client']['name']);
        Assert::assertSame('Daniel Ong', $rental['created_by']['name']);
        Assert::assertSame(3, $rental['days']);
        Assert::assertSame('72.00', $rental['total_amount']);
        Assert::assertSame(['cancel'], $rental['allowed_actions']);
    }

    #[Examples(4, 6)]
    #[Examples(8, 12)]
    #[Examples(6, 7)]
    #[Examples(3, 12)]
    #[Examples(5, 9)]
    public function takenDatesAreRefused(ApiTester $I, Example $example): void
    {
        $I->call('POST /rentals', body: [
            'motorcycle_id' => $I->motorcycle('MR-6001')->id,
            'start_date' => ApiTester::day($example[0]),
            'end_date' => ApiTester::day($example[1]),
        ]);

        $I->seeError(409, 'motorcycle_unavailable');
    }

    public function rentalsMayTouchButNotOverlap(ApiTester $I): void
    {
        $I->book('MR-6001', 3, 5);
        $I->book('MR-6001', 9, 10);
    }

    public function anOverdueMotorcycleCannotBeBookedFromToday(ApiTester $I): void
    {
        $I->call('POST /rentals', body: [
            'motorcycle_id' => $I->motorcycle('MR-2002')->id,
            'start_date' => ApiTester::day(0),
            'end_date' => ApiTester::day(1),
        ]);
        $I->seeError(409, 'motorcycle_unavailable');

        $I->book('MR-2002', 1, 2);
    }

    public function motorcyclesOutOfServiceCannotBeBooked(ApiTester $I): void
    {
        foreach (['MR-5002', 'MR-6002'] as $plateNumber) {
            $I->call('POST /rentals', body: [
                'motorcycle_id' => $I->motorcycle($plateNumber)->id,
                'start_date' => ApiTester::day(1),
                'end_date' => ApiTester::day(2),
            ]);
            $I->seeError(409, 'motorcycle_not_in_service');
        }
    }

    public function cancellingFreesTheDates(ApiTester $I): void
    {
        $rental = $I->book('MR-1002', 1, 4);
        $I->call('POST /rentals/{id}/cancel', ['id' => $rental['id']]);
        $cancelled = $I->seeAnswer(200);
        Assert::assertSame('cancelled', $cancelled['status']);
        Assert::assertSame('0.00', $cancelled['total_amount']);
        Assert::assertNotNull($cancelled['cancelled_at']);
        Assert::assertSame([], $cancelled['allowed_actions']);

        $I->amSignedInAs('priya');
        $I->book('MR-1002', 1, 4);
    }

    public function thePriceStaysAsItWasWhenBooked(ApiTester $I): void
    {
        $rental = $I->book('MR-1002', 1, 4);
        Motorcycle::updateAll(['daily_rate' => '99.00'], ['plate_number' => 'MR-1002']);

        $I->call('GET /rentals/{id}', ['id' => $rental['id']]);
        $later = $I->seeAnswer(200);
        Assert::assertSame(['24.00', '72.00'], [$later['daily_rate'], $later['total_amount']]);
    }

    /** An admin changes the rate while the client is still looking at the old price. */
    public function nobodyBooksAtAPriceTheyHaveNotSeen(ApiTester $I): void
    {
        Motorcycle::updateAll(['daily_rate' => '26.00'], ['plate_number' => 'MR-1002']);
        $I->call('POST /rentals', body: [
            'motorcycle_id' => $I->motorcycle('MR-1002')->id,
            'start_date' => ApiTester::day(1),
            'end_date' => ApiTester::day(4),
            'expected_total' => '72.00',
        ]);
        $I->seeError(409, 'price_changed');

        Assert::assertSame('78.00', $I->book('MR-1002', 1, 4, ['expected_total' => '78'])['total_amount']);
    }

    public function clientsCannotBookForSomeoneElse(ApiTester $I): void
    {
        $I->call('POST /rentals', body: [
            'motorcycle_id' => $I->motorcycle('MR-1002')->id,
            'start_date' => ApiTester::day(1),
            'end_date' => ApiTester::day(2),
            'client_id' => $I->person('priya')->id,
        ]);

        $I->seeError(403, 'forbidden');
    }

    public function agentsBookForWalkInClients(ApiTester $I): void
    {
        $I->amSignedInAs('marco');
        $rental = $I->book('MR-1002', 0, 1, ['client_id' => $I->person('tom')->id]);

        Assert::assertSame('Tom Becker', $rental['client']['name']);
        Assert::assertSame('Marco Reyes', $rental['created_by']['name']);
        Assert::assertSame(['check_out', 'cancel'], $rental['allowed_actions']);
    }

    public function agentsMustSayWhichClientItIsFor(ApiTester $I): void
    {
        $I->amSignedInAs('marco');
        $booking = [
            'motorcycle_id' => $I->motorcycle('MR-1002')->id,
            'start_date' => ApiTester::day(1),
            'end_date' => ApiTester::day(2),
        ];

        $I->call('POST /rentals', body: $booking);
        $I->seeError(422, 'validation_failed', 'client_id');

        $I->call('POST /rentals', body: [...$booking, 'client_id' => $I->person('lena')->id]);
        $I->seeError(422, 'validation_failed', 'client_id');
    }

    #[Examples([], ['motorcycle_id', 'start_date', 'end_date'])]
    #[Examples(['motorcycle_id' => 999999], ['motorcycle_id'])]
    #[Examples(['motorcycle_id' => [1]], ['motorcycle_id'])]
    #[Examples(['start_date' => '2026-03-14'], ['start_date'])]
    #[Examples(['start_date' => '2026-02-30'], ['start_date'])]
    #[Examples(['start_date' => ['2026-03-16']], ['start_date'])]
    #[Examples(['end_date' => '2026-03-16'], ['end_date'])]
    #[Examples(['end_date' => '2062-03-18'], ['end_date'])]
    #[Examples(['expected_total' => 'much'], ['expected_total'])]
    public function wrongInputIsExplained(ApiTester $I, Example $example): void
    {
        $good = ['motorcycle_id' => $I->motorcycle('MR-1002')->id, 'start_date' => '2026-03-16', 'end_date' => '2026-03-18'];

        $I->call('POST /rentals', body: $example[0] === [] ? [] : [...$good, ...$example[0]]);

        $I->seeError(422, 'validation_failed', ...$example[1]);
    }
}
