<?php

declare(strict_types=1);

namespace app\components;

use yii\log\Target;

/**
 * Sends log messages to the container log, so `docker compose logs api` shows them.
 */
final class StderrTarget extends Target
{
    public function export(): void
    {
        $lines = array_map($this->formatMessage(...), $this->messages);
        file_put_contents('php://stderr', implode("\n", $lines) . "\n");
    }
}
