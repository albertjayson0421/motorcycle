<?php

declare(strict_types=1);

use app\components\ApiErrorHandler;
use app\components\RoleChecker;
use app\models\User;
use yii\helpers\ArrayHelper;
use yii\web\JsonParser;
use yii\web\Response;

return ArrayHelper::merge(require __DIR__ . '/base.php', [
    'id' => 'motorcycle-rental-api',
    'controllerNamespace' => 'app\controllers',
    'params' => [
        // The API documentation page runs on its own port, so the browser needs to know it is welcome here.
        'corsOrigins' => array_filter([getenv('DOCS_ORIGIN')]),
    ],
    'components' => [
        'request' => [
            // The API has no cookies or HTML forms. Requests are signed with a bearer token.
            'enableCookieValidation' => false,
            'enableCsrfValidation' => false,
            'enableCsrfCookie' => false,
            'parsers' => ['application/json' => JsonParser::class],
        ],
        'user' => [
            'identityClass' => User::class,
            'enableSession' => false,
            'loginUrl' => null,
            'accessChecker' => RoleChecker::class,
        ],
        'response' => [
            'format' => Response::FORMAT_JSON,
            // Rentals hold names and phone numbers, so a browser on a shared computer must not keep the answers.
            'on beforeSend' => static fn() => Yii::$app->response->headers->set('Cache-Control', 'no-store'),
        ],
        'errorHandler' => [
            'class' => ApiErrorHandler::class,
        ],
        'urlManager' => [
            'enablePrettyUrl' => true,
            'enableStrictParsing' => true,
            'showScriptName' => false,
            'cache' => false,
            'rules' => require __DIR__ . '/routes.php',
        ],
    ],
]);
