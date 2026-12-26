<?php

declare(strict_types=1);

namespace app\components;

use app\models\User;
use Yii;
use yii\rbac\CheckAccessInterface;

/**
 * Lets Yii's own AccessControl filter check a person's role by name, such as 'roles' => ['agent', 'admin'].
 *
 * Yii's full RBAC keeps roles and permissions in tables of their own. Three fixed roles don't need that.
 */
final class RoleChecker implements CheckAccessInterface
{
    public function checkAccess($userId, $permissionName, $params = []): bool
    {
        $person = Yii::$app->user->identity;

        return $person instanceof User && $person->role === $permissionName;
    }
}
