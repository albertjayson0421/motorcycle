<?php

declare(strict_types=1);

namespace app\controllers;

use app\components\Clock;
use app\forms\BookingForm;
use app\forms\RentalSearch;
use app\models\Handover;
use app\models\Rental;
use app\presenters\RentalPresenter;
use app\services\RentalService;
use Yii;
use yii\data\ActiveDataProvider;
use yii\web\ForbiddenHttpException;
use yii\web\NotFoundHttpException;

/**
 * Rentals. The rules are in RentalService. This class only reads requests and sends answers.
 */
final class RentalController extends ApiController
{
    public function __construct(
        $id,
        $module,
        private readonly Clock $clock,
        private readonly RentalService $rentals,
        private readonly RentalPresenter $presenter,
        array $config = [],
    ) {
        parent::__construct($id, $module, $config);
    }

    protected function access(): array
    {
        return [
            'index' => self::SIGNED_IN,
            'view' => self::SIGNED_IN,
            'create' => self::SIGNED_IN,
            'cancel' => self::SIGNED_IN,
            'check-out' => self::STAFF,
            'check-in' => self::STAFF,
        ];
    }

    /** GET /rentals */
    public function actionIndex(): ActiveDataProvider
    {
        return $this->page($this->search(new RentalSearch($this->clock))->query($this->me()), $this->present(...));
    }

    /** GET /rentals/{id} */
    public function actionView(int $id): array
    {
        return $this->present($this->find($id));
    }

    /** POST /rentals: clients book for themselves, and staff book for a client. */
    public function actionCreate(): array
    {
        $me = $this->me();
        $booking = $this->fill(new BookingForm($this->clock));
        if (!$me->isStaff()) {
            $booking->client_id ??= $me->id;
            if ((int) $booking->client_id !== $me->id) {
                throw new ForbiddenHttpException('You can only book for yourself.');
            }
        }
        $this->valid($booking);

        $rental = $this->rentals->book(
            (int) $booking->motorcycle_id,
            (int) $booking->client_id,
            $booking->start_date,
            $booking->end_date,
            $me,
            $booking->expected_total,
        );
        Yii::$app->response->setStatusCode(201);

        return $this->present($rental);
    }

    /** POST /rentals/{id}/cancel */
    public function actionCancel(int $id): array
    {
        return $this->present($this->rentals->cancel($this->find($id)->id));
    }

    /** POST /rentals/{id}/check-out */
    public function actionCheckOut(int $id): array
    {
        return $this->present($this->rentals->checkOut($this->find($id)->id, $this->fill(new Handover()), $this->me()));
    }

    /** POST /rentals/{id}/check-in */
    public function actionCheckIn(int $id): array
    {
        return $this->present($this->rentals->checkIn($this->find($id)->id, $this->fill(new Handover()), $this->me()));
    }

    /** Someone else's rental doesn't exist as far as a client can tell. */
    private function find(int $id): Rental
    {
        return Rental::find()->visibleTo($this->me())->andWhere(['rental.id' => $id])->one()
            ?? throw new NotFoundHttpException('This rental was not found.');
    }

    private function present(Rental $rental): array
    {
        return $this->presenter->rental($rental, $this->me());
    }
}
