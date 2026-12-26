<?php

declare(strict_types=1);

namespace app\tests\Unit;

use app\models\Handover;
use app\models\Motorcycle;
use app\models\Rental;
use app\seeds\DemoData;
use Codeception\Test\Unit;
use Yii;
use yii\db\Exception as DbException;
use yii\db\IntegrityException;

/**
 * Some rules are also enforced by the database, so a bug in the application can't break them.
 */
final class DatabaseGuardsTest extends Unit
{
    protected function _before(): void
    {
        Yii::createObject(DemoData::class)->load();
    }

    public function testRentalMustEndAfterItStarts(): void
    {
        $rental = Rental::findOne(['status' => Rental::STATUS_RESERVED]);
        self::assertNotNull($rental);

        $this->expectException(DbException::class);
        $this->expectExceptionMessage('ck-rental-dates');
        Rental::updateAll(['end_date' => $rental->start_date], ['id' => $rental->id]);
    }

    public function testRentalCannotBeCheckedOutTwice(): void
    {
        $checkOut = Handover::findOne(['type' => Handover::TYPE_CHECK_OUT]);
        self::assertNotNull($checkOut);

        $this->expectException(IntegrityException::class);
        $this->expectExceptionMessage('uq-handover-rental-type');
        Yii::$app->db->createCommand()->insert(Handover::tableName(), [
            'rental_id' => $checkOut->rental_id,
            'type' => Handover::TYPE_CHECK_OUT,
            'recorded_by' => $checkOut->recorded_by,
            'recorded_at' => $checkOut->recorded_at,
            'odometer_km' => $checkOut->odometer_km,
            'fuel_percent' => $checkOut->fuel_percent,
        ])->execute();
    }

    public function testMotorcycleWithRentalsCannotBeDeleted(): void
    {
        $rental = Rental::find()->one();
        self::assertInstanceOf(Rental::class, $rental);

        $this->expectException(IntegrityException::class);
        $this->expectExceptionMessage('fk-rental-motorcycle_id');
        Motorcycle::deleteAll(['id' => $rental->motorcycle_id]);
    }

    public function testStatusMustBeOneWeKnow(): void
    {
        $this->expectException(DbException::class);
        Rental::updateAll(['status' => 'overdue'], ['status' => Rental::STATUS_ACTIVE]);
    }
}
