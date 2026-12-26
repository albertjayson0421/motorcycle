<?php

declare(strict_types=1);

use yii\db\Connection;

// The tests get their own database, so running them never touches the demo data.
$database = getenv('DB_NAME') . (YII_ENV_TEST ? '_test' : '');

return [
    'class' => Connection::class,
    'dsn' => sprintf('mysql:host=%s;dbname=%s', getenv('DB_HOST'), $database),
    'username' => getenv('DB_USER'),
    'password' => getenv('DB_PASSWORD'),
    'charset' => 'utf8mb4',
];
