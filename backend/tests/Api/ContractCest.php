<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\models\Rental;
use app\tests\Support\ApiTester;
use app\tests\Support\Contract;
use Codeception\Attribute\DataProvider;
use Codeception\Example;
use PHPUnit\Framework\Assert;
use Yii;

/**
 * Tries every operation in docs/api.yaml as every role, and compares the result with "x-roles".
 */
final class ContractCest
{
    private const PEOPLE = ['client' => 'daniel', 'agent' => 'marco', 'admin' => 'admin'];

    #[DataProvider('operations')]
    public function onlyTheListedRolesAreLetIn(ApiTester $I, Example $example): void
    {
        [$operation, $allowed, $needsToken] = [$example['operation'], $example['allowed'], $example['needsToken']];
        $I->haveDemoData();

        foreach (['visitor', ...array_keys(self::PEOPLE)] as $role) {
            $role === 'visitor' ? $I->amVisitor() : $I->amSignedInAs(self::PEOPLE[$role]);
            $I->call($operation, str_contains($operation, '{id}') ? ['id' => $this->idFor($I, $operation)] : []);

            $status = Yii::$app->response->getStatusCode();
            $answer = $I->grabResponse();
            Assert::assertStringNotContainsString('Page not found', $answer, "$operation has no route.");
            Assert::assertLessThan(500, $status, "$operation as $role: $answer");
            if (in_array($role, $allowed, true) || !$needsToken) {
                Assert::assertNotContains($status, [401, 403], "$operation should be open to: $role.");
            } else {
                Assert::assertSame($role === 'visitor' ? 401 : 403, $status, "$operation should be closed to: $role.");
            }
        }
    }

    protected function operations(): array
    {
        $cases = [];
        foreach (Contract::operations() as $name => $operation) {
            $security = $operation['security'] ?? null;
            $cases[$name] = [
                'operation' => $name,
                'allowed' => $operation['x-roles'],
                // "security: []" means that the token doesn't matter at all.
                'needsToken' => $security !== [],
            ];
        }

        return $cases;
    }

    /** Something that exists and that everyone may see, so that only the role decides. */
    private function idFor(ApiTester $I, string $operation): int
    {
        return match (true) {
            str_contains($operation, '/rentals') => Rental::findOne(['client_id' => $I->person('daniel')->id])->id,
            str_contains($operation, '/motorcycles') => $I->motorcycle('MR-1002')->id,
            default => $I->person('marco')->id,
        };
    }
}
