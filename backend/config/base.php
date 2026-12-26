<?php

declare(strict_types=1);

use app\components\Clock;
use app\components\StderrTarget;

// Settings shared by the web app and the console.
return [
    'basePath' => dirname(__DIR__),
    'bootstrap' => ['log'],
    'timeZone' => 'UTC',
    'params' => [
        'currency' => getenv('APP_CURRENCY') ?: 'USD',
    ],
    'container' => [
        'singletons' => [
            Clock::class => [
                'class' => Clock::class,
                'timezone' => getenv('APP_TIMEZONE') ?: 'UTC',
            ],
        ],
    ],
    'components' => [
        'db' => require __DIR__ . '/db.php',
        'security' => [
            // Password hashing is slow on purpose. The tests don't need it to be.
            'passwordHashCost' => YII_ENV_TEST ? 4 : 13,
        ],
        'log' => [
            'targets' => [
                [
                    'class' => StderrTarget::class,
                    'levels' => ['error', 'warning'],
                    // A wrong URL or a refused request is normal, not an application error.
                    'except' => ['yii\web\HttpException:4*'],
                    // Request bodies and headers hold passwords and tokens, so never log them.
                    'logVars' => [],
                ],
            ],
        ],
    ],
];
