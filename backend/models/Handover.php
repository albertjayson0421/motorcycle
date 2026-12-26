<?php

declare(strict_types=1);

namespace app\models;

use yii\db\ActiveQuery;
use yii\db\ActiveRecord;

/**
 * The record staff make when a motorcycle leaves with a client (check-out) or comes back (check-in).
 *
 * @property int $id
 * @property int $rental_id
 * @property string $type
 * @property int $recorded_by
 * @property string $recorded_at
 * @property int $odometer_km
 * @property int $fuel_percent
 * @property string|null $notes
 *
 * @property-read Rental $rental
 * @property-read User $recorder
 */
class Handover extends ActiveRecord
{
    public const TYPE_CHECK_OUT = 'check_out';
    public const TYPE_CHECK_IN = 'check_in';

    public static function tableName(): string
    {
        return '{{%handover}}';
    }

    public function rules(): array
    {
        return [
            ['notes', 'trim'],
            ['notes', 'default', 'value' => null],
            // The "!" stops a request from setting these. RentalService fills them in.
            [['!rental_id', '!type', '!recorded_by', '!recorded_at'], 'required'],
            ['!type', 'in', 'range' => [self::TYPE_CHECK_OUT, self::TYPE_CHECK_IN]],
            ['odometer_km', 'required', 'message' => 'Enter the odometer reading.'],
            ['fuel_percent', 'required', 'message' => 'Choose the fuel level.'],
            ['odometer_km', 'integer', 'min' => 0, 'max' => 4_000_000, 'message' => 'Enter whole kilometres, such as 12180.'],
            ['fuel_percent', 'integer', 'min' => 0, 'max' => 100],
            ['notes', 'string', 'max' => 1000],
        ];
    }

    public function attributeLabels(): array
    {
        return ['odometer_km' => 'Odometer', 'fuel_percent' => 'Fuel level'];
    }

    public function getRental(): ActiveQuery
    {
        return $this->hasOne(Rental::class, ['id' => 'rental_id']);
    }

    public function getRecorder(): ActiveQuery
    {
        return $this->hasOne(User::class, ['id' => 'recorded_by']);
    }
}
