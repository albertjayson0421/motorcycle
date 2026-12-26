<?php

declare(strict_types=1);

namespace app\tests\Unit;

use app\components\Clock;
use Codeception\Test\Unit;

final class ClockTest extends Unit
{
    public function testTodayFollowsTheShopAndNotTheServer(): void
    {
        // 20:00 UTC on New Year's Eve is already 04:00 on New Year's Day in Manila.
        $clock = new Clock(['timezone' => 'Asia/Manila', 'fixedNow' => '2026-12-31 20:00:00']);

        self::assertSame('2027-01-01', $clock->today());
        self::assertSame('2026-12-31', $clock->now()->format('Y-m-d'));
    }

    public function testShopTimesAreTurnedIntoUtc(): void
    {
        $clock = new Clock(['timezone' => 'Asia/Manila']);

        self::assertSame('2026-12-24 01:30:00', $clock->atShop('2026-12-24', '09:30')->format('Y-m-d H:i:s'));
    }
}
