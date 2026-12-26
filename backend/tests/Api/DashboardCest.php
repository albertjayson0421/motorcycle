<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\models\Rental;
use app\tests\Support\ApiTester;
use PHPUnit\Framework\Assert;

final class DashboardCest
{
    public function _before(ApiTester $I): void
    {
        $I->haveDemoData();
        $I->amSignedInAs('admin');
    }

    /** This month 4 days at 65.00, 3 + 2 late days at 58.00, and 2 days at 18.00 were paid. */
    public function theNumbersForTodayAndThisMonth(ApiTester $I): void
    {
        $this->seeNumbers($I, out: 3, dueToday: 1, overdue: 1, revenue: '586.00');

        $I->amOnDay(3);
        $this->seeNumbers($I, out: 3, dueToday: 1, overdue: 2, revenue: '586.00');
    }

    /** Day 17 is 1 April. In UTC it is still March until eight in the morning at the shop. */
    public function aMonthStartsAtMidnightAtTheShop(ApiTester $I): void
    {
        // The Rebel 500 was booked for 3 days at 62.00 and is 16 days late.
        $I->amOnDay(16, '23:30');
        $I->amSignedInAs('admin');
        $this->comesBack($I, 'MR-4001');
        $this->seeNumbers($I, out: 2, dueToday: 0, overdue: 2, revenue: '1764.00');

        $I->amOnDay(17, '00:30');
        $this->seeNumbers($I, out: 2, dueToday: 0, overdue: 2, revenue: '0.00');

        // The MT-07 was booked for 4 days at 72.00 and is 14 days late.
        $this->comesBack($I, 'MR-2001');
        $this->seeNumbers($I, out: 1, dueToday: 0, overdue: 1, revenue: '1296.00');
    }

    private function seeNumbers(ApiTester $I, int $out, int $dueToday, int $overdue, string $revenue): void
    {
        $I->call('GET /dashboard/summary');
        Assert::assertSame(
            ['out_now' => $out, 'due_today' => $dueToday, 'overdue' => $overdue, 'revenue_this_month' => $revenue],
            $I->seeAnswer(200),
        );
    }

    private function comesBack(ApiTester $I, string $plateNumber): void
    {
        $motorcycle = $I->motorcycle($plateNumber);
        $rental = Rental::findOne(['motorcycle_id' => $motorcycle->id, 'status' => Rental::STATUS_ACTIVE]);
        $I->call('POST /rentals/{id}/check-in', ['id' => $rental->id], ['odometer_km' => $motorcycle->odometer_km, 'fuel_percent' => 50]);
        $I->seeAnswer(200);
    }
}
