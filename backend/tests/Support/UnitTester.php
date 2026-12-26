<?php

declare(strict_types=1);

namespace app\tests\Support;

use Codeception\Actor;

/**
 * For tests that use classes directly, without going through HTTP.
 */
final class UnitTester extends Actor
{
    use _generated\UnitTesterActions;
}
