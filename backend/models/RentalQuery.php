<?php

declare(strict_types=1);

namespace app\models;

use yii\db\ActiveQuery;

/**
 * The questions the application asks about rentals.
 *
 * @extends ActiveQuery<Rental>
 */
final class RentalQuery extends ActiveQuery
{
    /** Clients see their own rentals. Agents and admins see all of them. */
    public function visibleTo(User $person): self
    {
        return $person->isStaff() ? $this : $this->andWhere(['rental.client_id' => $person->id]);
    }

    /** Out, and due back before today. */
    public function overdue(string $today): self
    {
        return $this->andWhere(self::overdueCondition($today));
    }

    /**
     * Rentals that keep a motorcycle from going out between two dates.
     *
     * Two rentals overlap when each one starts before the other ends. A motorcycle that is overdue still isn't here, so
     * it also blocks today, although its rental should have ended.
     */
    public function blocking(string $from, string $to, string $today): self
    {
        $overlapping = [
            'and',
            ['rental.status' => [Rental::STATUS_RESERVED, Rental::STATUS_ACTIVE]],
            ['<', 'rental.start_date', $to],
            ['>', 'rental.end_date', $from],
        ];

        return $this->andWhere($from <= $today ? ['or', $overlapping, self::overdueCondition($today)] : $overlapping);
    }

    /** Out now, or reserved for later. A reservation that nobody collected in time doesn't count. */
    public function outOrUpcoming(string $today): self
    {
        return $this->andWhere([
            'or',
            ['rental.status' => Rental::STATUS_ACTIVE],
            ['and', ['rental.status' => Rental::STATUS_RESERVED], ['>', 'rental.end_date', $today]],
        ]);
    }

    private static function overdueCondition(string $today): array
    {
        return ['and', ['rental.status' => Rental::STATUS_ACTIVE], ['<', 'rental.end_date', $today]];
    }
}
