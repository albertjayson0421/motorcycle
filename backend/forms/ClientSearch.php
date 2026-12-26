<?php

declare(strict_types=1);

namespace app\forms;

use app\models\User;
use yii\base\Model;
use yii\db\ActiveQuery;

/**
 * Finds clients by name, email or phone number.
 */
final class ClientSearch extends Model
{
    public mixed $q = null;

    public function rules(): array
    {
        return [
            ['q', 'trim'],
            ['q', 'string', 'max' => 100],
        ];
    }

    public function query(): ActiveQuery
    {
        return User::find()
            ->where(['role' => User::ROLE_CLIENT])
            ->andFilterWhere(['or', ['like', 'name', $this->q], ['like', 'email', $this->q], ['like', 'phone', $this->q]])
            ->orderBy(['name' => SORT_ASC, 'id' => SORT_ASC]);
    }
}
