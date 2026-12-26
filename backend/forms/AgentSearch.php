<?php

declare(strict_types=1);

namespace app\forms;

use app\models\User;
use yii\base\Model;
use yii\db\ActiveQuery;

/**
 * The filters on the agent list.
 */
final class AgentSearch extends Model
{
    public mixed $q = null;
    public mixed $status = null;

    public function rules(): array
    {
        return [
            ['q', 'trim'],
            ['q', 'string', 'max' => 100],
            ['status', 'in', 'range' => [User::STATUS_ACTIVE, User::STATUS_INACTIVE]],
        ];
    }

    public function query(): ActiveQuery
    {
        return User::find()
            ->where(['role' => User::ROLE_AGENT])
            ->andFilterWhere(['status' => $this->status])
            ->andFilterWhere(['or', ['like', 'name', $this->q], ['like', 'email', $this->q]])
            ->with('handoverTotal')
            ->orderBy(['name' => SORT_ASC, 'id' => SORT_ASC]);
    }
}
