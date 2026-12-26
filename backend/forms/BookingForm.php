<?php

declare(strict_types=1);

namespace app\forms;

use app\components\Clock;
use app\models\User;
use yii\base\Model;

/**
 * What someone sends to book a motorcycle. Agents and admins also say which client it is for.
 */
final class BookingForm extends Model
{
    public mixed $motorcycle_id = null;
    public mixed $start_date = null;
    public mixed $end_date = null;
    public mixed $client_id = null;
    public mixed $expected_total = null;

    public function __construct(private readonly Clock $clock, array $config = [])
    {
        parent::__construct($config);
    }

    public function rules(): array
    {
        return [
            ['motorcycle_id', 'required', 'message' => 'Choose a motorcycle.'],
            ['start_date', 'required', 'message' => 'Choose the start date.'],
            ['end_date', 'required', 'message' => 'Choose the return date.'],
            ['client_id', 'required', 'message' => 'Choose the client this rental is for.'],
            ['motorcycle_id', 'integer', 'message' => 'This motorcycle was not found.'],
            ['client_id', 'integer', 'message' => 'This client was not found.'],
            [
                'client_id',
                'exist',
                'targetClass' => User::class,
                'targetAttribute' => 'id',
                'filter' => ['role' => User::ROLE_CLIENT],
                'message' => 'This client was not found.',
            ],
            ...DatesForm::dateRules('start_date', 'end_date', $this->clock),
            ['expected_total', 'string'],
            [
                'expected_total',
                'match',
                'pattern' => '/^\d{1,10}(\.\d{1,2})?$/D',
                'message' => 'Enter an amount such as 45.00.',
            ],
        ];
    }
}
