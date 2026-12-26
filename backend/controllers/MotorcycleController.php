<?php

declare(strict_types=1);

namespace app\controllers;

use app\components\Clock;
use app\forms\DatesForm;
use app\forms\MotorcycleSearch;
use app\models\Motorcycle;
use app\presenters\MotorcyclePresenter;
use app\services\RentalService;
use Yii;
use yii\data\ActiveDataProvider;
use yii\web\NotFoundHttpException;

final class MotorcycleController extends ApiController
{
    public function __construct(
        $id,
        $module,
        private readonly Clock $clock,
        private readonly RentalService $rentals,
        private readonly MotorcyclePresenter $presenter,
        array $config = [],
    ) {
        parent::__construct($id, $module, $config);
    }

    protected function access(): array
    {
        return [
            'index' => self::EVERYONE,
            'view' => self::EVERYONE,
            'create' => self::ADMIN,
            'update' => self::ADMIN,
        ];
    }

    /** GET /motorcycles */
    public function actionIndex(): ActiveDataProvider
    {
        $viewer = $this->viewer();
        $search = $this->search(new MotorcycleSearch($this->clock));

        return $this->page(
            $search->query($viewer),
            fn(Motorcycle $motorcycle): array => $this->presenter->listed($motorcycle, $viewer, $search),
        );
    }

    /** GET /motorcycles/{id} */
    public function actionView(int $id): array
    {
        $viewer = $this->viewer();
        $dates = $this->search(new DatesForm($this->clock));

        return $this->presenter->detail($this->find($id), $viewer, $dates);
    }

    /** POST /motorcycles */
    public function actionCreate(): array
    {
        $motorcycle = $this->fill(new Motorcycle());
        $this->save($motorcycle);
        Yii::$app->response->setStatusCode(201);

        return $this->presenter->motorcycle($motorcycle, $this->me());
    }

    /** PATCH /motorcycles/{id}: changes the fields that were sent, and nothing else. */
    public function actionUpdate(int $id): array
    {
        $motorcycle = $this->rentals->changeMotorcycle(
            $this->find($id)->id,
            fn(Motorcycle $motorcycle) => $this->save($this->fill($motorcycle)),
        );

        return $this->presenter->motorcycle($motorcycle, $this->me());
    }

    /** Only staff know about motorcycles that are in maintenance or retired. */
    private function find(int $id): Motorcycle
    {
        $motorcycle = Motorcycle::findOne($id);
        $isVisible = $this->viewer()?->isStaff() || $motorcycle?->status === Motorcycle::STATUS_IN_SERVICE;

        return $motorcycle !== null && $isVisible ? $motorcycle : throw new NotFoundHttpException('This motorcycle was not found.');
    }
}
