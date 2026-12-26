<?php

declare(strict_types=1);

namespace app\tests\Unit;

use app\components\Clock;
use app\models\Handover;
use app\models\Motorcycle;
use app\models\Rental;
use app\models\User;
use app\seeds\DemoData;
use Codeception\Test\Unit;
use Yii;

/**
 * The demo data is written straight to the tables, so these tests hold it to the same rules as real rentals.
 */
final class DemoDataTest extends Unit
{
    private const TODAY = '2026-03-15';

    protected function _before(): void
    {
        $clock = Yii::$container->get(Clock::class);
        // Mid-morning at the shop, so today's demo events can't all have happened yet.
        $clock->fixedNow = $clock->atShop(self::TODAY, '10:00')->format('Y-m-d H:i:s');
        Yii::createObject(DemoData::class)->load();
    }

    public function testItHasEverythingTheDemoNeeds(): void
    {
        self::assertSame(15, (int) Motorcycle::find()->count());
        self::assertSame(1, (int) User::find()->where(['role' => User::ROLE_ADMIN])->count());
        self::assertSame(2, (int) User::find()->where(['role' => User::ROLE_AGENT])->count());
        self::assertSame(3, (int) User::find()->where(['role' => User::ROLE_CLIENT])->count());

        foreach (Rental::STATUSES as $status) {
            self::assertTrue(Rental::find()->where(['status' => $status])->exists(), "There is no $status rental.");
        }
        $active = Rental::find()->where(['status' => Rental::STATUS_ACTIVE]);
        self::assertSame(1, (int) (clone $active)->andWhere(['<', 'end_date', self::TODAY])->count(), 'One is overdue.');
        self::assertSame(1, (int) (clone $active)->andWhere(['end_date' => self::TODAY])->count(), 'One is due today.');
    }

    public function testRentalsOfTheSameMotorcycleNeverOverlap(): void
    {
        $overlaps = Rental::find()->alias('a')
            ->innerJoin(['b' => Rental::tableName()], 'a.motorcycle_id = b.motorcycle_id AND a.id < b.id')
            ->where('a.start_date < b.end_date AND b.start_date < a.end_date')
            ->andWhere(['<>', 'a.status', Rental::STATUS_CANCELLED])
            ->andWhere(['<>', 'b.status', Rental::STATUS_CANCELLED])
            ->count();

        self::assertSame(0, (int) $overlaps);
    }

    public function testHandoversMatchTheRentalStatus(): void
    {
        $expected = [
            Rental::STATUS_RESERVED => [],
            Rental::STATUS_CANCELLED => [],
            Rental::STATUS_ACTIVE => [Handover::TYPE_CHECK_OUT],
            Rental::STATUS_COMPLETED => [Handover::TYPE_CHECK_OUT, Handover::TYPE_CHECK_IN],
        ];

        foreach (Rental::find()->with('handovers')->all() as $rental) {
            $types = array_map(static fn(Handover $handover): string => $handover->type, $rental->handovers);
            self::assertEqualsCanonicalizing($expected[$rental->status], $types, "Rental $rental->reference");
        }
    }

    public function testPricesIncludeLateDays(): void
    {
        foreach (Rental::find()->all() as $rental) {
            $expected = $rental->status === Rental::STATUS_CANCELLED
                ? '0.00'
                : bcmul($rental->daily_rate, (string) ($rental->days() + $rental->late_days), 2);
            self::assertSame($expected, $rental->total_amount, "Rental $rental->reference");
        }

        $late = Rental::findOne(['late_days' => 2]);
        self::assertNotNull($late, 'One rental came back two days late.');
        // Three days booked plus two late days, at 58.00 a day.
        self::assertSame('290.00', $late->total_amount);
    }

    public function testOdometersOnlyGoUpAndEndAtTheMotorcyclesReading(): void
    {
        foreach (Motorcycle::find()->with('rentals.handovers')->all() as $motorcycle) {
            $readings = [];
            foreach ($motorcycle->rentals as $rental) {
                foreach ($rental->handovers as $handover) {
                    $readings[$handover->recorded_at] = $handover->odometer_km;
                }
            }
            ksort($readings);
            $inOrder = array_values($readings);
            $sorted = $inOrder;
            sort($sorted);

            self::assertSame($sorted, $inOrder, "Motorcycle $motorcycle->plate_number");
            if ($inOrder !== []) {
                self::assertSame(end($inOrder), $motorcycle->odometer_km, "Motorcycle $motorcycle->plate_number");
            }
        }
    }

    public function testNothingHappenedInTheFuture(): void
    {
        $now = Yii::$container->get(Clock::class)->now()->format('Y-m-d H:i:s');

        self::assertFalse(Handover::find()->where(['>', 'recorded_at', $now])->exists());
        self::assertFalse(Rental::find()->where(['>', 'created_at', $now])->exists());
        self::assertFalse(Rental::find()->where(['>', 'cancelled_at', $now])->exists());
    }
}
