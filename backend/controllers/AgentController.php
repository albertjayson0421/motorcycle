<?php

declare(strict_types=1);

namespace app\controllers;

use app\forms\AgentSearch;
use app\models\User;
use app\presenters\UserPresenter;
use Yii;
use yii\data\ActiveDataProvider;
use yii\web\NotFoundHttpException;

/**
 * Agent accounts, managed by admins.
 */
final class AgentController extends ApiController
{
    public function __construct($id, $module, private readonly UserPresenter $presenter, array $config = [])
    {
        parent::__construct($id, $module, $config);
    }

    protected function access(): array
    {
        return [
            'index' => self::ADMIN,
            'view' => self::ADMIN,
            'create' => self::ADMIN,
            'update' => self::ADMIN,
            'activate' => self::ADMIN,
            'deactivate' => self::ADMIN,
        ];
    }

    /** GET /agents */
    public function actionIndex(): ActiveDataProvider
    {
        return $this->page($this->search(new AgentSearch())->query(), $this->presenter->agent(...));
    }

    /** GET /agents/{id} */
    public function actionView(int $id): array
    {
        return $this->presenter->agent($this->find($id));
    }

    /** POST /agents */
    public function actionCreate(): array
    {
        $agent = $this->fill(new User(['role' => User::ROLE_AGENT, 'scenario' => User::SCENARIO_ACCOUNT]));
        $this->save($agent);
        Yii::$app->response->setStatusCode(201);

        return $this->presenter->agent($agent);
    }

    /** PATCH /agents/{id}: changes the fields that were sent. A new password signs the agent out everywhere. */
    public function actionUpdate(int $id): array
    {
        $agent = $this->find($id);
        $agent->setScenario(User::SCENARIO_ACCOUNT);
        $this->save($this->fill($agent));

        return $this->presenter->agent($agent);
    }

    /** POST /agents/{id}/activate */
    public function actionActivate(int $id): array
    {
        return $this->switchTo(User::STATUS_ACTIVE, $id);
    }

    /** POST /agents/{id}/deactivate: signs the agent out everywhere. Their past work stays on record. */
    public function actionDeactivate(int $id): array
    {
        return $this->switchTo(User::STATUS_INACTIVE, $id);
    }

    private function switchTo(string $status, int $id): array
    {
        $agent = $this->find($id);
        $agent->status = $status;
        $this->save($agent);

        return $this->presenter->agent($agent);
    }

    /** Clients and admins are not agents, so they can't be changed here. */
    private function find(int $id): User
    {
        return User::findOne(['id' => $id, 'role' => User::ROLE_AGENT]) ?? throw new NotFoundHttpException('This agent was not found.');
    }
}
