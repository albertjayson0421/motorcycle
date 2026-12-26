<?php

declare(strict_types=1);

namespace app\components;

use yii\web\ErrorHandler;
use yii\web\HttpException;

/**
 * Gives every error the same JSON shape, as described in docs/api.yaml:
 * {"error": {"code": "not_found", "message": "..."}}
 */
final class ApiErrorHandler extends ErrorHandler
{
    private const CODES = [
        400 => 'bad_request',
        401 => 'unauthorized',
        403 => 'forbidden',
        404 => 'not_found',
        503 => 'service_unavailable',
    ];

    protected function convertExceptionToArray($exception): array
    {
        if ($exception instanceof ApiException) {
            $error = ['code' => $exception->errorCode, 'message' => $exception->getMessage()];
            if ($exception->fields !== []) {
                $error['fields'] = $exception->fields;
            }

            return ['error' => $error];
        }

        if ($exception instanceof HttpException) {
            $fallback = $exception->statusCode >= 500 ? 'server_error' : 'bad_request';

            return [
                'error' => [
                    'code' => self::CODES[$exception->statusCode] ?? $fallback,
                    'message' => $exception->statusCode === 401 ? 'Please sign in.' : $exception->getMessage(),
                ],
            ];
        }

        $error = ['code' => 'server_error', 'message' => 'Something went wrong on the server.'];
        if (YII_DEBUG) {
            $error['debug'] = [
                'type' => $exception::class,
                'message' => $exception->getMessage(),
                'at' => $exception->getFile() . ':' . $exception->getLine(),
            ];
        }

        return ['error' => $error];
    }
}
