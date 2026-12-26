<?php

declare(strict_types=1);

namespace app\components;

use DateTimeImmutable;
use DateTimeZone;
use yii\base\BaseObject;

/**
 * The only place the application asks what time it is.
 *
 * Moments are stored in UTC. "Today" is the calendar date at the shop, because bookings, due
 * dates and late days follow the shop's day and not the server's. Tests can stop the clock by
 * setting $fixedNow.
 */
final class Clock extends BaseObject
{
    public string $timezone = 'UTC';

    /** A UTC moment such as "2026-12-24 01:30:00", or null for the real time. */
    public ?string $fixedNow = null;

    public function now(): DateTimeImmutable
    {
        return new DateTimeImmutable($this->fixedNow ?? 'now', new DateTimeZone('UTC'));
    }

    /** The shop's current date, as YYYY-MM-DD. */
    public function today(): string
    {
        return $this->now()->setTimezone(new DateTimeZone($this->timezone))->format('Y-m-d');
    }

    /** The UTC moment for a date and time at the shop. */
    public function atShop(string $date, string $time): DateTimeImmutable
    {
        return new DateTimeImmutable("$date $time", new DateTimeZone($this->timezone))
            ->setTimezone(new DateTimeZone('UTC'));
    }
}
