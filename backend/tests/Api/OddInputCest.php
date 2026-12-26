<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\models\Rental;
use app\seeds\DemoData;
use app\tests\Support\ApiTester;
use app\tests\Support\Contract;
use Codeception\Attribute\DataProvider;
use Codeception\Example;
use LogicException;
use PHPUnit\Framework\Assert;
use Yii;

/**
 * Sends odd values to every field and filter in docs/api.yaml, one at a time. Whatever someone sends, the answer must be
 * one that the contract promises, and never a 500.
 */
final class OddInputCest
{
    private const PEOPLE = ['visitor' => null, 'client' => 'daniel', 'agent' => 'marco', 'admin' => 'admin'];

    #[DataProvider('operationsWithABody')]
    public function everyFieldCopesWithAnything(ApiTester $I, Example $example): void
    {
        $operation = $example['operation'];
        $this->signIn($I, $operation);
        $params = str_contains($operation, '{id}') ? ['id' => $this->idFor($I, $operation)] : [];
        $good = $this->goodBody($I, $operation);
        $odd = [
            null, true, false, 0, -1, 1.5, 1e20, 99_999_999_999, '', '0', '+7', "7\n", '1e3', '٣', '99999999.99', '-', "long\0enough",
            '😀', '<b>', str_repeat('é', 3000), [], ['x'], ['a' => 'b'],
        ];

        foreach (array_keys($good) as $field) {
            foreach ($odd as $value) {
                $this->undoing(fn() => $this->check($I, $operation, $params, [...$good, $field => $value]));
            }
        }
        $this->undoing(function () use ($I, $operation, $params, $good): void {
            $I->call($operation, $params, $good);
            Assert::assertLessThan(300, Yii::$app->response->getStatusCode(), 'Without the odd value it must work: ' . $I->grabResponse());
        });
    }

    protected function operationsWithABody(): array
    {
        return self::cases(static fn(array $operation): bool => isset($operation['requestBody']));
    }

    #[DataProvider('operationsWithFilters')]
    public function everyFilterCopesWithAnything(ApiTester $I, Example $example): void
    {
        $operation = $example['operation'];
        $this->signIn($I, $operation);
        $params = str_contains($operation, '{id}') ? ['id' => $this->idFor($I, $operation)] : [];

        foreach (Contract::filters($operation) as $filter) {
            foreach (['', '0', '-1', '1.5', '99999999999999999999', 'true', '%', "\0", "\xFF", '😀', str_repeat('x', 3000), ['x'], ['a' => 'b']] as $value) {
                $this->check($I, $operation, [...$params, $filter => $value]);
            }
        }
    }

    protected function operationsWithFilters(): array
    {
        return self::cases(static fn(array $operation, string $name): bool => Contract::filters($name) !== []);
    }

    #[DataProvider('operationsWithABody')]
    public function aBodyThatIsNotAJsonObjectIsRefused(ApiTester $I, Example $example): void
    {
        $operation = $example['operation'];
        $this->signIn($I, $operation);
        [$method, $path] = explode(' ', $operation);
        $url = str_contains($path, '{id}') ? str_replace('{id}', (string) $this->idFor($I, $operation), $path) : $path;

        foreach (['{"name":', '"text"', '7'] as $body) {
            $I->haveHttpHeader('Content-Type', 'application/json');
            $I->send($method, $url, $body);

            Assert::assertSame(400, Yii::$app->response->getStatusCode(), "$operation with $body");
            Assert::assertSame([], Contract::problems($operation, 400, $I->grabResponse()));
        }
    }

    private function signIn(ApiTester $I, string $operation): void
    {
        $I->haveDemoData();
        $roles = Contract::operations()[$operation]['x-roles'];
        $person = self::PEOPLE[end($roles)];
        $person === null ? $I->amVisitor() : $I->amSignedInAs($person);
    }

    private function check(ApiTester $I, string $operation, array $params, array $body = []): void
    {
        $I->call($operation, $params, $body);
        $status = Yii::$app->response->getStatusCode();
        $answer = $I->grabResponse();
        Assert::assertSame(
            [],
            Contract::problems($operation, $status, $answer),
            sprintf('%s with %s answered %d: %s', $operation, mb_strimwidth((string) json_encode([$params, $body]), 0, 400, '…'), $status, $answer),
        );
    }

    /** Takes back what a request changed, so the next one starts from the same demo data. */
    private function undoing(callable $request): void
    {
        Yii::$app->db->pdo->exec('SAVEPOINT before_request');
        $request();
        Yii::$app->db->pdo->exec('ROLLBACK TO SAVEPOINT before_request');
    }

    private function goodBody(ApiTester $I, string $operation): array
    {
        $person = ['name' => 'Ana Lima', 'email' => 'ana@example.com', 'phone' => '+1 555 0199'];

        return match ($operation) {
            'POST /auth/register', 'POST /agents', 'PATCH /agents/{id}' => [...$person, 'password' => 'long-enough'],
            'POST /auth/login' => ['email' => 'daniel@example.com', 'password' => DemoData::PASSWORD],
            'POST /clients' => $person,
            'POST /motorcycles', 'PATCH /motorcycles/{id}' => [
                'plate_number' => 'MR-9001', 'brand' => 'Honda', 'model' => 'ADV160', 'year' => 2026, 'category' => 'scooter',
                'engine_cc' => 157, 'daily_rate' => '28.50', 'odometer_km' => 12, 'status' => 'maintenance',
                'image_url' => '/images/motorcycles/honda-adv160.webp', 'description' => 'Nearly new.',
            ],
            'POST /rentals' => [
                'motorcycle_id' => $I->motorcycle('MR-1002')->id, 'client_id' => $I->person('daniel')->id,
                'start_date' => ApiTester::day(1), 'end_date' => ApiTester::day(3), 'expected_total' => '48.00',
            ],
            'POST /rentals/{id}/check-out', 'POST /rentals/{id}/check-in' => [
                'odometer_km' => 90_000, 'fuel_percent' => 75, 'notes' => 'New scratch on the left mirror.',
            ],
            default => throw new LogicException("What does a good body for $operation look like?"),
        };
    }

    private function idFor(ApiTester $I, string $operation): int
    {
        return match (true) {
            str_contains($operation, '/check-out') => $this->rentalOf($I, 'MR-1003', Rental::STATUS_RESERVED),
            str_contains($operation, '/check-in') => $this->rentalOf($I, 'MR-2001', Rental::STATUS_ACTIVE),
            str_contains($operation, '/motorcycles') => $I->motorcycle('MR-1002')->id,
            default => $I->person('marco')->id,
        };
    }

    private function rentalOf(ApiTester $I, string $plateNumber, string $status): int
    {
        return Rental::findOne(['motorcycle_id' => $I->motorcycle($plateNumber)->id, 'status' => $status])->id;
    }

    private static function cases(callable $isWanted): array
    {
        $names = array_keys(array_filter(Contract::operations(), $isWanted, ARRAY_FILTER_USE_BOTH));

        return array_combine($names, array_map(static fn(string $name): array => ['operation' => $name], $names));
    }
}
