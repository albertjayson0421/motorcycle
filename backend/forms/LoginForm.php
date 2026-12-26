<?php

declare(strict_types=1);

namespace app\forms;

use app\components\ApiException;
use app\models\User;
use Yii;
use yii\base\Model;

/**
 * Signing in with an email address and a password.
 */
final class LoginForm extends Model
{
    public mixed $email = null;
    public mixed $password = null;

    public function rules(): array
    {
        return [
            ['email', 'trim'],
            ['email', 'required', 'message' => 'Enter your email address.'],
            ['password', 'required', 'message' => 'Enter your password.'],
            [['email', 'password'], 'string'],
        ];
    }

    /** The person these details belong to. Anything else is refused. */
    public function user(): User
    {
        $user = User::findOne(['email' => $this->email]);
        if ($user?->password_hash === null) {
            // Takes as long as checking a real password, so the time doesn't tell which email addresses have an account.
            Yii::$app->security->generatePasswordHash($this->password);
            throw $this->wrong();
        }
        if (!Yii::$app->security->validatePassword($this->password, $user->password_hash)) {
            throw $this->wrong();
        }
        if ($user->status !== User::STATUS_ACTIVE) {
            throw new ApiException(403, 'account_inactive', 'Your account is switched off. Please ask an admin.');
        }

        return $user;
    }

    /** The same answer for a wrong email and a wrong password, so guessing here doesn't tell who has an account. */
    private function wrong(): ApiException
    {
        return new ApiException(401, 'invalid_credentials', 'The email address or password is wrong.');
    }
}
