<?php

declare(strict_types=1);

use app\models\User;

// Demo accounts. Everyone with "signs_in" uses the password in DemoData::PASSWORD.
return [
    ['role' => User::ROLE_ADMIN, 'name' => 'Rita Santos', 'email' => 'admin@example.com', 'phone' => '+1 555 0100', 'signs_in' => true],
    ['role' => User::ROLE_AGENT, 'name' => 'Marco Reyes', 'email' => 'marco@example.com', 'phone' => '+1 555 0101', 'signs_in' => true],
    ['role' => User::ROLE_AGENT, 'name' => 'Lena Cruz', 'email' => 'lena@example.com', 'phone' => '+1 555 0102', 'signs_in' => true],
    ['role' => User::ROLE_CLIENT, 'name' => 'Daniel Ong', 'email' => 'daniel@example.com', 'phone' => '+1 555 0110', 'signs_in' => true],
    ['role' => User::ROLE_CLIENT, 'name' => 'Priya Nair', 'email' => 'priya@example.com', 'phone' => '+1 555 0111', 'signs_in' => true],
    // A walk-in client: an agent books for them, and they have no online account.
    ['role' => User::ROLE_CLIENT, 'name' => 'Tom Becker', 'email' => 'tom@example.com', 'phone' => '+1 555 0112', 'signs_in' => false],
];
