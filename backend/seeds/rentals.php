<?php

declare(strict_types=1);

use app\models\Rental;

// Demo rentals. "booked", "start", "end", "returned" and "cancelled" count days from today: -3 is
// three days ago and 0 is today. "km" is the distance ridden and "fuel" the level at check-in.
return [
    // Finished rentals.
    [
        'motorcycle' => 'MR-4003', 'client' => 'daniel@example.com', 'booked_by' => 'daniel@example.com', 'status' => Rental::STATUS_COMPLETED,
        'booked' => -45, 'start' => -40, 'end' => -37, 'returned' => -37, 'agent' => 'marco@example.com', 'km' => 430, 'fuel' => 50,
    ],
    [
        'motorcycle' => 'MR-1002', 'client' => 'daniel@example.com', 'booked_by' => 'daniel@example.com', 'status' => Rental::STATUS_COMPLETED,
        'booked' => -27, 'start' => -24, 'end' => -20, 'returned' => -20, 'agent' => 'marco@example.com', 'km' => 310, 'fuel' => 75,
    ],
    [
        'motorcycle' => 'MR-6001', 'client' => 'priya@example.com', 'booked_by' => 'priya@example.com', 'status' => Rental::STATUS_COMPLETED,
        'booked' => -21, 'start' => -18, 'end' => -14, 'returned' => -14, 'agent' => 'lena@example.com', 'km' => 840, 'fuel' => 50,
        'notes' => 'Muddy but undamaged.',
    ],
    // Came back two days late.
    [
        'motorcycle' => 'MR-3001', 'client' => 'tom@example.com', 'booked_by' => 'lena@example.com', 'status' => Rental::STATUS_COMPLETED,
        'booked' => -14, 'start' => -12, 'end' => -9, 'returned' => -7, 'agent' => 'lena@example.com', 'km' => 520, 'fuel' => 25,
        'notes' => 'New scratch on the left mirror.',
    ],
    // Came back today, so this month always has some revenue.
    [
        'motorcycle' => 'MR-1001', 'client' => 'priya@example.com', 'booked_by' => 'priya@example.com', 'status' => Rental::STATUS_COMPLETED,
        'booked' => -4, 'start' => -2, 'end' => 0, 'returned' => 0, 'agent' => 'marco@example.com', 'km' => 95, 'fuel' => 100,
    ],

    // Out now: overdue, due today, and due later.
    [
        'motorcycle' => 'MR-2002', 'client' => 'priya@example.com', 'booked_by' => 'priya@example.com', 'status' => Rental::STATUS_ACTIVE,
        'booked' => -8, 'start' => -6, 'end' => -2, 'agent' => 'lena@example.com',
    ],
    [
        'motorcycle' => 'MR-4001', 'client' => 'tom@example.com', 'booked_by' => 'marco@example.com', 'status' => Rental::STATUS_ACTIVE,
        'booked' => -5, 'start' => -3, 'end' => 0, 'agent' => 'marco@example.com',
    ],
    [
        'motorcycle' => 'MR-2001', 'client' => 'daniel@example.com', 'booked_by' => 'daniel@example.com', 'status' => Rental::STATUS_ACTIVE,
        'booked' => -3, 'start' => -1, 'end' => 3, 'agent' => 'marco@example.com',
    ],

    // Coming up. The first one is ready to be checked out today.
    [
        'motorcycle' => 'MR-1003', 'client' => 'tom@example.com', 'booked_by' => 'lena@example.com', 'status' => Rental::STATUS_RESERVED,
        'booked' => -2, 'start' => 0, 'end' => 2,
    ],
    [
        'motorcycle' => 'MR-6001', 'client' => 'daniel@example.com', 'booked_by' => 'daniel@example.com', 'status' => Rental::STATUS_RESERVED,
        'booked' => -1, 'start' => 5, 'end' => 9,
    ],
    [
        'motorcycle' => 'MR-5001', 'client' => 'tom@example.com', 'booked_by' => 'marco@example.com', 'status' => Rental::STATUS_RESERVED,
        'booked' => -1, 'start' => 12, 'end' => 17,
    ],

    // Cancelled before it started.
    [
        'motorcycle' => 'MR-2003', 'client' => 'priya@example.com', 'booked_by' => 'priya@example.com', 'status' => Rental::STATUS_CANCELLED,
        'booked' => -4, 'start' => 2, 'end' => 5, 'cancelled' => -1,
    ],
];
