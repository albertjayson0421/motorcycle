<?php

declare(strict_types=1);

namespace app\services;

use app\components\Clock;
use app\models\Handover;
use app\models\Rental;
use DateTimeImmutable;

/**
 * The numbers an admin wants to see first.
 */
final class DashboardService
{
    public function __construct(private readonly Clock $clock)
    {
    }

    /**
     * @return array{out_now: int, due_today: int, overdue: int, revenue_this_month: string}
     */
    public function summary(): array
    {
        $today = $this->clock->today();

        return [
            'out_now' => (int) Rental::find()->where(['status' => Rental::STATUS_ACTIVE])->count(),
            'due_today' => (int) Rental::find()->where(['status' => Rental::STATUS_ACTIVE, 'end_date' => $today])->count(),
            'overdue' => (int) Rental::find()->overdue($today)->count(),
            'revenue_this_month' => $this->revenue(new DateTimeImmutable($today)->modify('first day of this month')),
        ];
    }

    /** What the rentals that came back in one month cost. Clients pay at check-in, so that is when it counts. */
    private function revenue(DateTimeImmutable $firstDay): string
    {
        $total = Rental::find()
            ->innerJoinWith('handovers', false)
            ->where(['handover.type' => Handover::TYPE_CHECK_IN])
            ->andWhere(['>=', 'handover.recorded_at', $this->midnight($firstDay)])
            ->andWhere(['<', 'handover.recorded_at', $this->midnight($firstDay->modify('+1 month'))])
            ->sum('rental.total_amount');

        return bcadd((string) $total, '0', 2);
    }

    /** A month starts at midnight at the shop, while the database keeps times in UTC. */
    private function midnight(DateTimeImmutable $day): string
    {
        return $this->clock->atShop($day->format('Y-m-d'), '00:00')->format('Y-m-d H:i:s');
    }
}
