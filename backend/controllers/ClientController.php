<?php

declare(strict_types=1);

namespace app\controllers;

use app\forms\ClientSearch;
use app\models\User;
use app\presenters\UserPresenter;
use Yii;
use yii\data\ActiveDataProvider;

/**
 * Clients, for agents who book for someone at the counter.
 */
final class ClientController extends ApiController
{
    public function __construct($id, $module, private readonly UserPresenter $presenter, array $config = [])
    {
        parent::__construct($id, $module, $config);
    }

    protected function access(): array
    {
        return [
            'index' => self::STAFF,
            'create' => self::STAFF,
        ];
    }

    /** GET /clients */
    public function actionIndex(): ActiveDataProvider
    {
        return $this->page($this->search(new ClientSearch())->query(), $this->presenter->client(...));
    }

    /** POST /clients: a walk-in client without a password, who therefore can't sign in. */
    public function actionCreate(): array
    {
        $client = $this->fill(new User(['role' => User::ROLE_CLIENT]));
        $this->save($client);
        Yii::$app->response->setStatusCode(201);

        return $this->presenter->client($client);
    }
}
