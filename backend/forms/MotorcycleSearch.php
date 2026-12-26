<?php

declare(strict_types=1);

namespace app\forms;

use app\models\Motorcycle;
use app\models\Rental;
use app\models\User;
use yii\db\ActiveQuery;

/**
 * The filters on the motorcycle list.
 */
final class MotorcycleSearch extends DatesForm
{
    private const SORTS = [
        'brand' => ['brand' => SORT_ASC, 'model' => SORT_ASC, 'id' => SORT_ASC],
        'daily_rate' => ['daily_rate' => SORT_ASC, 'id' => SORT_ASC],
        '-daily_rate' => ['daily_rate' => SORT_DESC, 'id' => SORT_ASC],
        '-year' => ['year' => SORT_DESC, 'id' => SORT_ASC],
    ];

    public mixed $q = null;
    public mixed $category = null;
    public mixed $min_rate = null;
    public mixed $max_rate = null;
    public mixed $status = null;
    public mixed $sort = null;

    public function rules(): array
    {
        return [
            ...parent::rules(),
            ['q', 'trim'],
            ['q', 'string', 'max' => 100],
            ['category', 'in', 'range' => Motorcycle::CATEGORIES],
            ['status', 'in', 'range' => Motorcycle::STATUSES],
            [
                ['min_rate', 'max_rate'],
                'match',
                'pattern' => '/^\d{1,8}(\.\d{1,2})?$/',
                'message' => 'Enter an amount such as 45.00.',
            ],
            ['sort', 'default', 'value' => 'brand'],
            ['sort', 'in', 'range' => array_keys(self::SORTS)],
        ];
    }

    public function query(?User $viewer): ActiveQuery
    {
        $isStaff = $viewer?->isStaff() ?? false;
        $query = Motorcycle::find()
            ->andFilterWhere(['category' => $this->category])
            ->andFilterWhere(['>=', 'daily_rate', $this->min_rate])
            ->andFilterWhere(['<=', 'daily_rate', $this->max_rate])
            // Only staff may search by plate number, because only staff can see it.
            ->andFilterWhere(['like', $isStaff ? "CONCAT_WS(' ', brand, model, plate_number)" : "CONCAT_WS(' ', brand, model)", $this->q])
            ->orderBy(self::SORTS[$this->sort]);

        if ($isStaff) {
            $query->with('activeRental')->andFilterWhere(['status' => $this->status]);
        } else {
            $query->andWhere(['status' => Motorcycle::STATUS_IN_SERVICE]);
        }

        if ($this->hasDates()) {
            $taken = Rental::find()
                ->where('rental.motorcycle_id = motorcycle.id')
                ->blocking($this->from, $this->to, $this->clock->today());
            $query->andWhere(['status' => Motorcycle::STATUS_IN_SERVICE])->andWhere(['not exists', $taken]);
        }

        return $query;
    }
}
