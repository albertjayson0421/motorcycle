<?php

declare(strict_types=1);

// Set before Yii loads: config/db.php uses the test database when YII_ENV is "test".
define('YII_ENV', 'test');
define('YII_DEBUG', true);

require __DIR__ . '/../config/bootstrap.php';

// Lets the tests use our classes before the application has started.
Yii::setAlias('@app', dirname(__DIR__));
