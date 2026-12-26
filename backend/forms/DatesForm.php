<?php

declare(strict_types=1);

namespace app\forms;

use app\components\Clock;
use DateTimeImmutable;
use yii\base\Model;

/**
 * The dates someone wants to ride: "from" is the first day, and "to" is the day the motorcycle comes back. Both are
 * optional, but one needs the other.
 */
class DatesForm extends Model
{
    public mixed $from = null;
    public mixed $to = null;

    public function __construct(protected readonly Clock $clock, array $config = [])
    {
        parent::__construct($config);
    }

    public function formName(): string
    {
        return '';
    }

    public function rules(): array
    {
        return [
            ['from', 'required', 'when' => fn(): bool => !$this->isEmpty($this->to), 'message' => 'Choose the start date as well.'],
            ['to', 'required', 'when' => fn(): bool => !$this->isEmpty($this->from), 'message' => 'Choose the return date as well.'],
            ...self::dateRules('from', 'to', $this->clock),
        ];
    }

    public function hasDates(): bool
    {
        return !$this->isEmpty($this->from);
    }

    /**
     * The rules for any pair of rental dates, whatever the fields are called.
     */
    public static function dateRules(string $from, string $to, Clock $clock): array
    {
        $today = $clock->today();
        $lastDay = new DateTimeImmutable($today)->modify('+1 year')->format('Y-m-d');
        $isDate = static fn(Model $form): bool => !$form->hasErrors($from);

        return [
            [
                [$from, $to],
                'date',
                'format' => 'php:Y-m-d',
                'strictDateFormat' => true,
                'message' => 'Enter a date that exists, such as 2026-12-24.',
            ],
            [$from, 'compare', 'compareValue' => $today, 'operator' => '>=', 'message' => 'Choose today or a later date.'],
            [
                $to,
                'compare',
                'compareAttribute' => $from,
                'operator' => '>',
                'when' => $isDate,
                'message' => 'The return date must be after the start date.',
            ],
            [
                $to,
                'compare',
                'compareValue' => $lastDay,
                'operator' => '<=',
                'message' => 'You can book up to one year ahead.',
            ],
        ];
    }

    private function isEmpty(mixed $value): bool
    {
        return $value === null || $value === '' || $value === [];
    }
}
