<?php

declare(strict_types=1);

namespace app\tests\Unit;

use app\components\Clock;
use app\models\Motorcycle;
use app\models\Rental;
use app\seeds\DemoData;
use Codeception\Attribute\DataProvider;
use Codeception\Test\Unit;
use Yii;

/**
 * Which rentals keep a motorcycle from going out? Everything about availability depends on this one query.
 */
final class BlockingRentalsTest extends Unit
{
    private const TODAY = '2026-03-15';

    protected function _before(): void
    {
        Yii::$container->get(Clock::class)->fixedNow = self::TODAY . ' 04:00:00';
        Yii::createObject(DemoData::class)->load();
    }

    public static function cases(): array
    {
        return [
            // The CB500X is reserved from the 20th to the 24th.
            'ends when the other starts' => ['MR-6001', '2026-03-18', '2026-03-20', false],
            'starts when the other ends' => ['MR-6001', '2026-03-24', '2026-03-26', false],
            'overlaps the first day' => ['MR-6001', '2026-03-18', '2026-03-21', true],
            'overlaps the last day' => ['MR-6001', '2026-03-23', '2026-03-26', true],
            'lies inside' => ['MR-6001', '2026-03-21', '2026-03-22', true],
            'surrounds it' => ['MR-6001', '2026-03-16', '2026-03-30', true],
            'is exactly the same' => ['MR-6001', '2026-03-20', '2026-03-24', true],

            // The 390 Duke was due back on the 13th and is still out.
            'overdue, from today' => ['MR-2002', '2026-03-15', '2026-03-16', true],
            'overdue, from tomorrow' => ['MR-2002', '2026-03-16', '2026-03-18', false],

            // The Rebel 500 is out and due back today.
            'due back today, from today' => ['MR-4001', '2026-03-15', '2026-03-16', false],

            // The Street Triple had a rental from the 17th to the 20th, but it was cancelled.
            'cancelled' => ['MR-2003', '2026-03-17', '2026-03-20', false],
            // The Click125 came back this morning.
            'completed' => ['MR-1001', '2026-03-15', '2026-03-16', false],
        ];
    }

    #[DataProvider('cases')]
    public function testItFindsRentalsThatAreInTheWay(string $plateNumber, string $from, string $to, bool $isBlocked): void
    {
        $motorcycle = Motorcycle::findOne(['plate_number' => $plateNumber]);

        $query = Rental::find()->where(['motorcycle_id' => $motorcycle->id])->blocking($from, $to, self::TODAY);

        self::assertSame($isBlocked, $query->exists());
    }
}
