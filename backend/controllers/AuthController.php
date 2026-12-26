<?php

declare(strict_types=1);

namespace app\controllers;

use app\forms\LoginForm;
use app\models\AccessToken;
use app\models\User;
use app\presenters\UserPresenter;
use Yii;

final class AuthController extends ApiController
{
    public function __construct($id, $module, private readonly UserPresenter $presenter, array $config = [])
    {
        parent::__construct($id, $module, $config);
    }

    protected function access(): array
    {
        return [
            'register' => self::EVERYONE,
            'login' => self::EVERYONE,
            'logout' => self::SIGNED_IN,
            'me' => self::SIGNED_IN,
        ];
    }

    public function behaviors(): array
    {
        $behaviors = parent::behaviors();
        // Someone whose old token expired must still be able to sign in again.
        $behaviors['authenticator']['except'] = ['register', 'login'];

        return $behaviors;
    }

    /** POST /auth/register: a client creates their own account and is signed in. */
    public function actionRegister(): array
    {
        $user = $this->fill(new User(['role' => User::ROLE_CLIENT, 'scenario' => User::SCENARIO_ACCOUNT]));
        $this->save($user);
        Yii::$app->response->setStatusCode(201);

        return $this->presenter->session($user, AccessToken::issue($user));
    }

    /** POST /auth/login */
    public function actionLogin(): array
    {
        $user = $this->valid($this->fill(new LoginForm()))->user();

        return $this->presenter->session($user, AccessToken::issue($user));
    }

    /** POST /auth/logout: ends this token. Other devices stay signed in. */
    public function actionLogout(): void
    {
        $this->me()->currentToken?->delete();
        Yii::$app->response->setStatusCode(204);
    }

    /** GET /auth/me */
    public function actionMe(): array
    {
        return $this->presenter->account($this->me());
    }
}
