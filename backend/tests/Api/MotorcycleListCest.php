<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\models\Motorcycle;
use app\tests\Support\ApiTester;
use Codeception\Attribute\Examples;
use Codeception\Example;
use PHPUnit\Framework\Assert;

final class MotorcycleListCest
{
    public function _before(ApiTester $I): void
    {
        $I->haveDemoData();
    }

    public function visitorsSeeWhatIsInServiceWithoutPlateNumbers(ApiTester $I): void
    {
        $I->call('GET /motorcycles', ['status' => 'retired']);

        $list = $I->seeAnswer(200);
        Assert::assertSame(13, $list['_meta']['totalCount']);
        Assert::assertSame(['in_service'], array_values(array_unique(array_column($list['items'], 'status'))));
        Assert::assertArrayNotHasKey('plate_number', $list['items'][0]);
        Assert::assertArrayNotHasKey('is_out', $list['items'][0]);
    }

    public function staffSeeTheWholeFleetAndWhichOnesAreOut(ApiTester $I): void
    {
        $I->amSignedInAs('marco');
        $I->call('GET /motorcycles');

        $list = $I->seeAnswer(200);
        Assert::assertSame(15, $list['_meta']['totalCount']);
        $isOut = array_column($list['items'], 'is_out', 'plate_number');
        Assert::assertTrue($isOut['MR-2001']);
        Assert::assertFalse($isOut['MR-1003'], 'Reserved, but not collected yet.');

        $I->call('GET /motorcycles', ['status' => 'maintenance']);
        Assert::assertSame(['MR-5002'], array_column($I->seeAnswer(200)['items'], 'plate_number'));
    }

    /** MR-6001, the CB500X, is reserved from day 5 to day 9. */
    #[Examples(3, 5, true)]
    #[Examples(9, 11, true)]
    #[Examples(4, 6, false)]
    #[Examples(8, 10, false)]
    #[Examples(6, 7, false)]
    #[Examples(4, 10, false)]
    public function datesLeaveOutTakenMotorcycles(ApiTester $I, Example $example): void
    {
        $I->call('GET /motorcycles', ['from' => ApiTester::day($example[0]), 'to' => ApiTester::day($example[1])]);

        Assert::assertSame($example[2], in_array('CB500X', array_column($I->seeAnswer(200)['items'], 'model'), true));
    }

    public function anOverdueMotorcycleIsTakenTodayButNotTomorrow(ApiTester $I): void
    {
        $I->call('GET /motorcycles', ['from' => ApiTester::day(0), 'to' => ApiTester::day(2), 'q' => '390 duke']);
        Assert::assertSame([], $I->seeAnswer(200)['items']);

        $I->call('GET /motorcycles', ['from' => ApiTester::day(1), 'to' => ApiTester::day(2), 'q' => '390 duke']);
        Assert::assertCount(1, $I->seeAnswer(200)['items']);
    }

    public function aMotorcycleDueBackTodayCanBeBookedFromToday(ApiTester $I): void
    {
        $I->call('GET /motorcycles', ['from' => ApiTester::day(0), 'to' => ApiTester::day(1), 'q' => 'rebel']);

        Assert::assertCount(1, $I->seeAnswer(200)['items']);
    }

    public function datesAddAPrice(ApiTester $I): void
    {
        $I->call('GET /motorcycles', ['from' => ApiTester::day(1), 'to' => ApiTester::day(4), 'q' => 'click']);

        $quote = $I->seeAnswer(200)['items'][0]['quote'];
        Assert::assertSame(['days' => 3, 'total_amount' => '54.00', 'is_available' => true], $quote);
    }

    public function theListCanBeFilteredAndSorted(ApiTester $I): void
    {
        $I->call('GET /motorcycles', ['category' => 'cruiser', 'max_rate' => '100', 'sort' => '-daily_rate']);
        Assert::assertSame(['Rebel 500', 'Meteor 350'], array_column($I->seeAnswer(200)['items'], 'model'));

        $I->call('GET /motorcycles', ['q' => 'yamaha mt', 'min_rate' => '72.00']);
        Assert::assertSame(['MT-07'], array_column($I->seeAnswer(200)['items'], 'model'));
    }

    public function onlyStaffCanSearchByPlateNumber(ApiTester $I): void
    {
        $I->call('GET /motorcycles', ['q' => 'MR-2003']);
        Assert::assertSame([], $I->seeAnswer(200)['items']);

        $I->amSignedInAs('lena');
        $I->call('GET /motorcycles', ['q' => 'MR-2003']);
        Assert::assertCount(1, $I->seeAnswer(200)['items']);
    }

    public function longListsComeInPages(ApiTester $I): void
    {
        $I->call('GET /motorcycles', ['per-page' => 5, 'page' => 3]);
        $list = $I->seeAnswer(200);
        Assert::assertCount(3, $list['items']);
        Assert::assertSame(['totalCount' => 13, 'pageCount' => 3, 'currentPage' => 3, 'perPage' => 5], $list['_meta']);
        Assert::assertArrayNotHasKey('next', $list['_links']);

        $I->call('GET /motorcycles', ['per-page' => 5000]);
        Assert::assertSame(50, $I->seeAnswer(200)['_meta']['perPage'], 'Nobody can ask for everything at once.');
    }

    #[Examples(['from' => '2026-03-20'], ['to'])]
    #[Examples(['to' => '2026-03-20'], ['from'])]
    #[Examples(['from' => '2026-03-20', 'to' => '2026-03-20'], ['to'])]
    #[Examples(['from' => '2026-03-14', 'to' => '2026-03-20'], ['from'])]
    #[Examples(['from' => '2026-04-31', 'to' => '2026-05-02'], ['from'])]
    #[Examples(['from' => '2026-3-20', 'to' => '2026-03-25'], ['from'])]
    #[Examples(['from' => '2026-03-20', 'to' => '2027-03-16'], ['to'])]
    #[Examples(['from' => ['x'], 'to' => ['y']], ['from', 'to'])]
    #[Examples(['category' => 'boat', 'status' => 'gone', 'sort' => 'id', 'min_rate' => '-1'], ['category', 'status', 'sort', 'min_rate'])]
    public function wrongFiltersAreExplained(ApiTester $I, Example $example): void
    {
        $I->call('GET /motorcycles', $example[0]);

        $I->seeError(422, 'validation_failed', ...$example[1]);
    }

    public function oneMotorcycleShowsWhenItIsTaken(ApiTester $I): void
    {
        $I->call('GET /motorcycles/{id}', ['id' => $I->motorcycle('MR-2001')->id]);
        $ranges = $I->seeAnswer(200)['booked_ranges'];
        Assert::assertSame([['from' => ApiTester::TODAY, 'to' => ApiTester::day(3)]], $ranges, 'It left yesterday.');

        $I->call('GET /motorcycles/{id}', ['id' => $I->motorcycle('MR-2002')->id]);
        $ranges = $I->seeAnswer(200)['booked_ranges'];
        Assert::assertSame([['from' => ApiTester::TODAY, 'to' => ApiTester::day(1)]], $ranges, 'It is overdue.');

        $I->call('GET /motorcycles/{id}', ['id' => $I->motorcycle('MR-2003')->id]);
        Assert::assertSame([], $I->seeAnswer(200)['booked_ranges'], 'Its only rental was cancelled.');
    }

    /** MR-2002 is overdue, and the next client has booked it from tomorrow. */
    #[Examples(0)]
    #[Examples(1)]
    public function rentalsWithoutAFreeDayInBetweenAreOnePeriod(ApiTester $I, Example $example): void
    {
        $I->amSignedInAs('daniel');
        $I->book('MR-2002', 1, 4);
        $I->book('MR-2002', 6, 7);

        $I->amOnDay($example[0]);
        $I->call('GET /motorcycles/{id}', ['id' => $I->motorcycle('MR-2002')->id]);

        Assert::assertSame([
            ['from' => ApiTester::day($example[0]), 'to' => ApiTester::day(4)],
            ['from' => ApiTester::day(6), 'to' => ApiTester::day(7)],
        ], $I->seeAnswer(200)['booked_ranges']);
    }

    public function oneMotorcycleHasAPriceForTheChosenDates(ApiTester $I): void
    {
        $id = $I->motorcycle('MR-6001')->id;

        $I->call('GET /motorcycles/{id}', ['id' => $id, 'from' => ApiTester::day(9), 'to' => ApiTester::day(11)]);
        $quote = $I->seeAnswer(200)['quote'];
        Assert::assertSame(['days' => 2, 'total_amount' => '130.00', 'is_available' => true], $quote);

        $I->call('GET /motorcycles/{id}', ['id' => $id, 'from' => ApiTester::day(8), 'to' => ApiTester::day(11)]);
        Assert::assertFalse($I->seeAnswer(200)['quote']['is_available']);

        $I->call('GET /motorcycles/{id}', ['id' => $id, 'from' => ApiTester::day(8)]);
        $I->seeError(422, 'validation_failed', 'to');
    }

    public function motorcyclesOutOfServiceAreHiddenFromVisitors(ApiTester $I): void
    {
        $id = $I->motorcycle('MR-5002')->id;
        Assert::assertSame(Motorcycle::STATUS_MAINTENANCE, $I->motorcycle('MR-5002')->status);

        $I->call('GET /motorcycles/{id}', ['id' => $id]);
        $I->seeError(404, 'not_found');
        $I->call('GET /motorcycles/{id}', ['id' => 999999]);
        $I->seeError(404, 'not_found');

        $I->amSignedInAs('marco');
        $I->call('GET /motorcycles/{id}', ['id' => $id, 'from' => ApiTester::day(1), 'to' => ApiTester::day(2)]);
        Assert::assertFalse($I->seeAnswer(200)['quote']['is_available']);
    }
}
