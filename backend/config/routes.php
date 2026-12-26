<?php

declare(strict_types=1);

// Every URL the API answers. The contract for each one is in docs/api.yaml. An id has at most ten digits, because no
// record can have a longer one.
return [
    'GET,HEAD api/v1/health' => 'system/health',
    'GET,HEAD api/v1/meta' => 'system/meta',
    'OPTIONS api/v1/<path:.+>' => 'system/preflight',

    'POST api/v1/auth/register' => 'auth/register',
    'POST api/v1/auth/login' => 'auth/login',
    'POST api/v1/auth/logout' => 'auth/logout',
    'GET,HEAD api/v1/auth/me' => 'auth/me',

    'GET,HEAD api/v1/motorcycles' => 'motorcycle/index',
    'POST api/v1/motorcycles' => 'motorcycle/create',
    'GET,HEAD api/v1/motorcycles/<id:\d{1,10}>' => 'motorcycle/view',
    'PATCH api/v1/motorcycles/<id:\d{1,10}>' => 'motorcycle/update',

    'GET,HEAD api/v1/rentals' => 'rental/index',
    'POST api/v1/rentals' => 'rental/create',
    'GET,HEAD api/v1/rentals/<id:\d{1,10}>' => 'rental/view',
    'POST api/v1/rentals/<id:\d{1,10}>/cancel' => 'rental/cancel',
    'POST api/v1/rentals/<id:\d{1,10}>/check-out' => 'rental/check-out',
    'POST api/v1/rentals/<id:\d{1,10}>/check-in' => 'rental/check-in',

    'GET,HEAD api/v1/clients' => 'client/index',
    'POST api/v1/clients' => 'client/create',

    'GET,HEAD api/v1/agents' => 'agent/index',
    'POST api/v1/agents' => 'agent/create',
    'GET,HEAD api/v1/agents/<id:\d{1,10}>' => 'agent/view',
    'PATCH api/v1/agents/<id:\d{1,10}>' => 'agent/update',
    'POST api/v1/agents/<id:\d{1,10}>/activate' => 'agent/activate',
    'POST api/v1/agents/<id:\d{1,10}>/deactivate' => 'agent/deactivate',

    'GET,HEAD api/v1/dashboard/summary' => 'dashboard/summary',
];
