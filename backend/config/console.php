<?php

declare(strict_types=1);

use yii\helpers\ArrayHelper;

return ArrayHelper::merge(require __DIR__ . '/base.php', [
    'id' => 'motorcycle-rental-console',
    'controllerNamespace' => 'app\commands',
]);
