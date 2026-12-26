<?php

declare(strict_types=1);

namespace app\models;

use DateTimeImmutable;
use yii\db\ActiveQuery;
use yii\db\ActiveRecord;

/**
 * One booking of one motorcycle by one client.
 *
 * @property int $id
 * @property string $reference
 * @property int $motorcycle_id
 * @property int $client_id
 * @property int $created_by
 * @property string $status
 * @property string $start_date
 * @property string $end_date
 * @property string $daily_rate
 * @property int $late_days
 * @property string $total_amount
 * @property string|null $cancelled_at
 * @property string $created_at
 * @property string $updated_at
 *
 * @property-read Motorcycle $motorcycle
 * @property-read User $client
 * @property-read User $creator
 * @property-read Handover[] $handovers
 */
class Rental extends ActiveRecord
{
    public const STATUS_RESERVED = 'reserved';
    public const STATUS_ACTIVE = 'active';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_CANCELLED = 'cancelled';

    public const STATUSES = [
        self::STATUS_RESERVED,
        self::STATUS_ACTIVE,
        self::STATUS_COMPLETED,
        self::STATUS_CANCELLED,
    ];

    public static function tableName(): string
    {
        return '{{%rental}}';
    }

    public static function find(): RentalQuery
    {
        return new RentalQuery(static::class);
    }

    public function rules(): array
    {
        return [
            ['status', 'default', 'value' => self::STATUS_RESERVED],
            ['reference', 'default', 'value' => self::unusedReference(...)],
            [['motorcycle_id', 'client_id', 'created_by', 'start_date', 'end_date', 'daily_rate', 'total_amount'], 'required'],
            [['start_date', 'end_date'], 'date', 'format' => 'php:Y-m-d'],
            [
                'end_date',
                'compare',
                'compareAttribute' => 'start_date',
                'operator' => '>',
                'message' => 'The return date must be after the start date.',
            ],
            ['status', 'in', 'range' => self::STATUSES],
            ['motorcycle_id', 'exist', 'targetRelation' => 'motorcycle'],
            ['client_id', 'exist', 'targetRelation' => 'client'],
            ['created_by', 'exist', 'targetRelation' => 'creator'],
        ];
    }

    /** The number of days booked. */
    public function days(): int
    {
        return self::daysBetween($this->start_date, $this->end_date);
    }

    /** Counts like hotel nights: from the 1st to the 5th is four days. */
    public static function daysBetween(string $from, string $to): int
    {
        return (int) new DateTimeImmutable($from)->diff(new DateTimeImmutable($to))->days;
    }

    /** Calculated as text, because floating point can't hold every amount exactly. */
    public static function price(string $dailyRate, int $days): string
    {
        return bcmul($dailyRate, (string) $days, 2);
    }

    public function getMotorcycle(): ActiveQuery
    {
        return $this->hasOne(Motorcycle::class, ['id' => 'motorcycle_id']);
    }

    public function getClient(): ActiveQuery
    {
        return $this->hasOne(User::class, ['id' => 'client_id']);
    }

    public function getCreator(): ActiveQuery
    {
        return $this->hasOne(User::class, ['id' => 'created_by']);
    }

    public function getHandovers(): ActiveQuery
    {
        return $this->hasMany(Handover::class, ['rental_id' => 'id']);
    }

    /** A code like "R-7K3M9Q". It leaves out characters that are easy to mix up, such as 0 and O. */
    private static function unusedReference(): string
    {
        $alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
        do {
            $reference = 'R-';
            for ($i = 0; $i < 6; $i++) {
                $reference .= $alphabet[random_int(0, strlen($alphabet) - 1)];
            }
        } while (self::find()->where(['reference' => $reference])->exists());

        return $reference;
    }
}
