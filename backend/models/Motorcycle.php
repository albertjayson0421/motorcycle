<?php

declare(strict_types=1);

namespace app\models;

use app\components\Clock;
use Yii;
use yii\db\ActiveQuery;
use yii\db\ActiveRecord;

/**
 * One physical motorcycle.
 *
 * @property int $id
 * @property string $plate_number
 * @property string $brand
 * @property string $model
 * @property int $year
 * @property string $category
 * @property int $engine_cc
 * @property string $daily_rate
 * @property int $odometer_km
 * @property string $status
 * @property string|null $image_url
 * @property string|null $description
 * @property string $created_at
 * @property string $updated_at
 *
 * @property-read Rental[] $rentals
 * @property-read Rental|null $activeRental
 */
class Motorcycle extends ActiveRecord
{
    public const STATUS_IN_SERVICE = 'in_service';
    public const STATUS_MAINTENANCE = 'maintenance';
    public const STATUS_RETIRED = 'retired';

    public const STATUSES = [self::STATUS_IN_SERVICE, self::STATUS_MAINTENANCE, self::STATUS_RETIRED];
    public const CATEGORIES = ['scooter', 'naked', 'sport', 'cruiser', 'touring', 'adventure'];

    public static function tableName(): string
    {
        return '{{%motorcycle}}';
    }

    public function rules(): array
    {
        $isNew = static fn(self $motorcycle): bool => $motorcycle->isNewRecord;
        $thisYear = (int) substr(Yii::$container->get(Clock::class)->today(), 0, 4);

        return [
            [['plate_number', 'brand', 'model', 'image_url', 'description'], 'trim'],
            ['plate_number', 'filter', 'filter' => mb_strtoupper(...), 'skipOnEmpty' => true, 'skipOnArray' => true],
            [['image_url', 'description'], 'default', 'value' => null],
            // A new motorcycle can leave these two out. Later they can change, but not go missing.
            ['odometer_km', 'default', 'value' => 0, 'when' => $isNew],
            ['status', 'default', 'value' => self::STATUS_IN_SERVICE, 'when' => $isNew],
            [
                ['plate_number', 'brand', 'model', 'year', 'category', 'engine_cc', 'daily_rate', 'odometer_km', 'status'],
                'required',
            ],
            ['plate_number', 'string', 'max' => 20],
            [
                'plate_number',
                'match',
                'pattern' => '/^[\p{L}\p{N}][\p{L}\p{N} .\-]*$/u',
                'message' => 'Use only letters, digits, spaces, dots and hyphens.',
            ],
            ['plate_number', 'unique', 'message' => 'Another motorcycle already has this plate number.'],
            ['brand', 'string', 'max' => 60],
            ['model', 'string', 'max' => 80],
            ['year', 'integer', 'min' => 1950, 'max' => $thisYear + 1],
            ['category', 'in', 'range' => self::CATEGORIES, 'strict' => true],
            ['engine_cc', 'integer', 'min' => 49, 'max' => 3000],
            ['daily_rate', 'string'],
            [
                'daily_rate',
                'match',
                // Seven digits at most, so that the total for a whole year still fits in its column.
                'pattern' => '/^(?!0+(\.0+)?$)\d{1,7}(\.\d{1,2})?$/',
                'message' => 'Enter a price above zero with at most two decimals, such as 45.00.',
            ],
            ['odometer_km', 'integer', 'min' => 0, 'max' => 4_000_000],
            ['status', 'in', 'range' => self::STATUSES, 'strict' => true],
            ['image_url', 'string', 'max' => 255],
            [
                'image_url',
                'match',
                'pattern' => '~^(/(?!/)|https://)\S+$~',
                'message' => 'Enter an address that starts with https://, or a path such as /images/motorcycles/honda-cb500x.webp.',
            ],
            ['description', 'string', 'max' => 2000],
        ];
    }

    public function attributeLabels(): array
    {
        return [
            'plate_number' => 'Plate number',
            'engine_cc' => 'Engine size',
            'daily_rate' => 'Daily rate',
            'odometer_km' => 'Odometer',
            'image_url' => 'Picture',
        ];
    }

    public function getRentals(): ActiveQuery
    {
        return $this->hasMany(Rental::class, ['motorcycle_id' => 'id']);
    }

    /** The rental it is out on right now, if any. */
    public function getActiveRental(): ActiveQuery
    {
        return $this->hasOne(Rental::class, ['motorcycle_id' => 'id'])->andWhere(['status' => Rental::STATUS_ACTIVE]);
    }
}
