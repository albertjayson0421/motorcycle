<?php

declare(strict_types=1);

namespace app\presenters;

use app\models\Handover;
use app\models\Rental;
use app\models\User;
use app\services\RentalService;
use yii\helpers\ArrayHelper;

final class RentalPresenter extends Presenter
{
    public function __construct(private readonly RentalService $rentals)
    {
    }

    public function rental(Rental $rental, User $viewer): array
    {
        $lateDays = $this->rentals->lateDays($rental);
        $handovers = ArrayHelper::index($rental->handovers, 'type');

        return [
            'id' => $rental->id,
            'reference' => $rental->reference,
            'status' => $rental->status,
            'is_overdue' => $this->rentals->isOverdue($rental),
            'start_date' => $rental->start_date,
            'end_date' => $rental->end_date,
            'days' => $rental->days(),
            'late_days' => $lateDays,
            'daily_rate' => $rental->daily_rate,
            'base_amount' => Rental::price($rental->daily_rate, $rental->days()),
            'late_amount' => Rental::price($rental->daily_rate, $lateDays),
            'total_amount' => $this->rentals->totalAmount($rental),
            'motorcycle' => [
                'id' => $rental->motorcycle->id,
                'brand' => $rental->motorcycle->brand,
                'model' => $rental->motorcycle->model,
                'plate_number' => $rental->motorcycle->plate_number,
                'image_url' => $rental->motorcycle->image_url,
            ],
            'client' => [
                'id' => $rental->client->id,
                'name' => $rental->client->name,
                'email' => $rental->client->email,
                'phone' => $rental->client->phone,
            ],
            'created_by' => $this->person($rental->creator),
            'created_at' => $this->time($rental->created_at),
            'cancelled_at' => $rental->cancelled_at === null ? null : $this->time($rental->cancelled_at),
            'check_out' => $this->handover($handovers[Handover::TYPE_CHECK_OUT] ?? null),
            'check_in' => $this->handover($handovers[Handover::TYPE_CHECK_IN] ?? null),
            'allowed_actions' => $this->rentals->allowedActions($rental, $viewer),
        ];
    }

    private function handover(?Handover $handover): ?array
    {
        return $handover === null ? null : [
            'recorded_at' => $this->time($handover->recorded_at),
            'recorded_by' => $this->person($handover->recorder),
            'odometer_km' => $handover->odometer_km,
            'fuel_percent' => $handover->fuel_percent,
            'notes' => $handover->notes,
        ];
    }

    private function person(User $user): array
    {
        return ['id' => $user->id, 'name' => $user->name];
    }
}
