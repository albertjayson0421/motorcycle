<?php

declare(strict_types=1);

namespace app\controllers;

use app\components\Clock;
use Yii;
use yii\db\Exception as DbException;
use yii\web\HttpException;

final class SystemController extends ApiController
{
    protected function access(): array
    {
        return [
            'health' => self::EVERYONE,
            'meta' => self::EVERYONE,
            'preflight' => self::EVERYONE,
        ];
    }

    public function behaviors(): array
    {
        $behaviors = parent::behaviors();
        // These actions are the same for everyone, so they never look at the token.
        unset($behaviors['authenticator']);

        return $behaviors;
    }

    /** GET /health: is the API up, and can it reach the database? */
    public function actionHealth(): array
    {
        try {
            Yii::$app->db->createCommand('SELECT 1')->queryScalar();
        } catch (DbException $e) {
            throw new HttpException(503, 'The database is not answering.', 0, $e);
        }

        return ['status' => 'ok'];
    }

    /** GET /meta: the shop settings the frontend needs before it can show dates and prices. */
    public function actionMeta(Clock $clock): array
    {
        return [
            'today' => $clock->today(),
            'timezone' => $clock->timezone,
            'currency' => Yii::$app->params['currency'],
        ];
    }

    /** OPTIONS on any URL: browsers ask this before they send a request from another origin. The CORS filter answers. */
    public function actionPreflight(): void
    {
        Yii::$app->response->setStatusCode(204);
    }
}
