<?php

declare(strict_types=1);

namespace app\presenters;

/**
 * Presenters turn records into the JSON that docs/api.yaml describes. What each role may see is decided here.
 */
abstract class Presenter
{
    /** The database keeps times in UTC as "2026-12-24 01:30:00". The API writes "2026-12-24T01:30:00Z". */
    protected function time(string $value): string
    {
        return str_replace(' ', 'T', $value) . 'Z';
    }
}
