<?php

declare(strict_types=1);

namespace app\forms;

use app\components\Clock;
use app\models\Rental;
use app\models\RentalQuery;
use app\models\User;
use yii\base\Model;

/**
 * The filters on the rental list.
 */
final class RentalSearch extends Model
{
    private const SORTS = [
        'start_date' => ['rental.start_date' => SORT_ASC, 'rental.id' => SORT_ASC],
        '-start_date' => ['rental.start_date' => SORT_DESC, 'rental.id' => SORT_DESC],
        'end_date' => ['rental.end_date' => SORT_ASC, 'rental.id' => SORT_ASC],
        '-created_at' => ['rental.created_at' => SORT_DESC, 'rental.id' => SORT_DESC],
    ];

    public mixed $status = null;
    public mixed $overdue = null;
    public mixed $start_date = null;
    public mixed $end_date = null;
    public mixed $on = null;
    public mixed $q = null;
    public mixed $motorcycle_id = null;
    public mixed $client_id = null;
    public mixed $sort = null;

    public function __construct(private readonly Clock $clock, array $config = [])
    {
        parent::__construct($config);
    }

    public function rules(): array
    {
        return [
            ['status', 'in', 'range' => Rental::STATUSES],
            ['overdue', 'in', 'range' => ['true', 'false', '1', '0']],
            [
                ['start_date', 'end_date', 'on'],
                'date',
                'format' => 'php:Y-m-d',
                'strictDateFormat' => true,
                'message' => 'Enter a date that exists, such as 2026-12-24.',
            ],
            ['q', 'trim'],
            ['q', 'string', 'max' => 100],
            [['motorcycle_id', 'client_id'], 'integer'],
            ['sort', 'default', 'value' => '-start_date'],
            ['sort', 'in', 'range' => array_keys(self::SORTS)],
        ];
    }

    /** Whatever the filters say, clients only ever get their own rentals. */
    public function query(User $viewer): RentalQuery
    {
        $query = Rental::find()
            ->visibleTo($viewer)
            ->joinWith(['motorcycle', 'client'])
            ->with(['creator', 'handovers.recorder'])
            ->andFilterWhere([
                'rental.status' => $this->status,
                'rental.start_date' => $this->start_date,
                'rental.end_date' => $this->end_date,
                'rental.motorcycle_id' => $this->motorcycle_id,
                'rental.client_id' => $this->client_id,
            ])
            ->andFilterWhere(['<=', 'rental.start_date', $this->on])
            ->andFilterWhere(['>', 'rental.end_date', $this->on])
            ->andFilterWhere([
                'or',
                ['like', 'rental.reference', $this->q],
                ['like', "CONCAT_WS(' ', motorcycle.brand, motorcycle.model, motorcycle.plate_number)", $this->q],
                ['like', 'user.name', $this->q],
            ])
            ->orderBy(self::SORTS[$this->sort]);

        return filter_var($this->overdue, FILTER_VALIDATE_BOOL) ? $query->overdue($this->clock->today()) : $query;
    }
}
