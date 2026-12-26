<?php

declare(strict_types=1);

namespace app\components;

use yii\web\HttpException;

/**
 * A refusal with a code that the frontend can act on. ApiErrorHandler turns it into JSON.
 */
final class ApiException extends HttpException
{
    /**
     * @param array<string, string[]> $fields the problems for each field
     */
    public function __construct(
        int $status,
        public readonly string $errorCode,
        string $message,
        public readonly array $fields = [],
    ) {
        parent::__construct($status, $message);
    }

    /** The request is fine, but a rental rule forbids it. The codes are listed in docs/api.yaml. */
    public static function rule(string $code, string $message): self
    {
        return new self(409, $code, $message);
    }

    /**
     * Some fields are missing or wrong.
     * @param array<string, string[]> $fields
     */
    public static function invalid(array $fields): self
    {
        return new self(422, 'validation_failed', 'Please check the highlighted fields.', $fields);
    }
}
