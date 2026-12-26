<?php

declare(strict_types=1);

namespace app\presenters;

use app\forms\DatesForm;
use app\models\Motorcycle;
use app\models\Rental;
use app\models\User;
use app\services\RentalService;

final class MotorcyclePresenter extends Presenter
{
    public function __construct(private readonly RentalService $rentals)
    {
    }

    /** One motorcycle in a list. With dates, the list only has motorcycles that are free on them. */
    public function listed(Motorcycle $motorcycle, ?User $viewer, DatesForm $dates): array
    {
        $json = $this->motorcycle($motorcycle, $viewer);
        if ($dates->hasDates()) {
            $json['quote'] = $this->quote($motorcycle, $dates, true);
        }

        return $json;
    }

    /** One motorcycle on its own, with the dates it is taken. */
    public function detail(Motorcycle $motorcycle, ?User $viewer, DatesForm $dates): array
    {
        $json = $this->motorcycle($motorcycle, $viewer);
        $json['booked_ranges'] = $this->rentals->bookedRanges($motorcycle);
        if ($dates->hasDates()) {
            $isAvailable = $this->rentals->isAvailable($motorcycle, $dates->from, $dates->to);
            $json['quote'] = $this->quote($motorcycle, $dates, $isAvailable);
        }

        return $json;
    }

    public function motorcycle(Motorcycle $motorcycle, ?User $viewer): array
    {
        $json = [
            'id' => $motorcycle->id,
            'brand' => $motorcycle->brand,
            'model' => $motorcycle->model,
            'year' => $motorcycle->year,
            'category' => $motorcycle->category,
            'engine_cc' => $motorcycle->engine_cc,
            'daily_rate' => $motorcycle->daily_rate,
            'odometer_km' => $motorcycle->odometer_km,
            'status' => $motorcycle->status,
            'image_url' => $motorcycle->image_url,
            'description' => $motorcycle->description,
        ];
        if ($viewer?->isStaff()) {
            $json['plate_number'] = $motorcycle->plate_number;
            $json['is_out'] = $motorcycle->activeRental !== null;
        }

        return $json;
    }

    private function quote(Motorcycle $motorcycle, DatesForm $dates, bool $isAvailable): array
    {
        $days = Rental::daysBetween($dates->from, $dates->to);

        return [
            'days' => $days,
            'total_amount' => Rental::price($motorcycle->daily_rate, $days),
            'is_available' => $isAvailable,
        ];
    }
}
