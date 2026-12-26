<?php

declare(strict_types=1);

require __DIR__ . '/../config/bootstrap.php';

(new yii\web\Application(require __DIR__ . '/../config/web.php'))->run();
