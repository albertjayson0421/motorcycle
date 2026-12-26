<?php

declare(strict_types=1);

namespace app\tests\Support;

use app\components\Clock;
use app\models\AccessToken;
use app\models\Motorcycle;
use app\models\User;
use app\seeds\DemoData;
use Codeception\Actor;
use DateTimeImmutable;
use PHPUnit\Framework\Assert;
use Yii;

/**
 * Talks to the API in the tests. Every answer is also compared with docs/api.yaml.
 */
final class ApiTester extends Actor
{
    use _generated\ApiTesterActions;

    /** The day the tests happen on. All demo data is counted from it. */
    public const TODAY = '2026-03-15';

    private string $operation = '';

    /** Loads the demo data and stops the clock at ten in the morning. */
    public function haveDemoData(): void
    {
        $this->amOnDay(0);
        Yii::createObject(DemoData::class)->load();
    }

    /** Moves the clock to a number of days from TODAY. The time is the shop's. */
    public function amOnDay(int $offset, string $time = '10:00'): void
    {
        $clock = Yii::$container->get(Clock::class);
        $clock->fixedNow = $clock->atShop(self::day($offset), $time)->format('Y-m-d H:i:s');
    }

    /** The date a number of days from TODAY. */
    public static function day(int $offset): string
    {
        return new DateTimeImmutable(self::TODAY)->modify("$offset days")->format('Y-m-d');
    }

    /** Signs in as "daniel" for daniel@example.com, and so on. */
    public function amSignedInAs(string $name): void
    {
        $this->haveHttpHeader('Authorization', 'Bearer ' . AccessToken::issue($this->person($name))['token']);
    }

    public function amVisitor(): void
    {
        $this->unsetHttpHeader('Authorization');
    }

    public function person(string $name): User
    {
        return User::findOne(['email' => "$name@example.com"]) ?? throw new \LogicException("There is no $name.");
    }

    public function motorcycle(string $plateNumber): Motorcycle
    {
        return Motorcycle::findOne(['plate_number' => $plateNumber]) ?? throw new \LogicException("There is no $plateNumber.");
    }

    /**
     * Sends a request to an operation from docs/api.yaml, such as "GET /rentals/{id}".
     * @param array<string, mixed> $params values for the path, and for the query string
     * @param array<string, mixed> $body
     */
    public function call(string $operation, array $params = [], array $body = []): void
    {
        $this->operation = $operation;
        [$method, $url] = explode(' ', $operation);
        $query = [];
        foreach ($params as $name => $value) {
            if (str_contains($url, '{' . $name . '}')) {
                $url = str_replace('{' . $name . '}', (string) $value, $url);
            } else {
                $query[$name] = $value;
            }
        }
        if ($query !== []) {
            $url .= '?' . http_build_query($query);
        }

        $this->haveHttpHeader('Content-Type', 'application/json');
        $this->send($method, $url, $method === 'GET' ? [] : $body);
    }

    /**
     * Checks the status, compares the body with the contract, and returns it.
     */
    public function seeAnswer(int $status): array
    {
        $body = $this->grabResponse();
        $this->seeResponseCodeIs($status);
        Assert::assertSame([], Contract::problems($this->operation, $status, $body), "$this->operation answered $body");

        return $body === '' ? [] : json_decode($body, true);
    }

    /** Checks a refusal: its status, its code, and for a 422 exactly which fields have problems. */
    public function seeError(int $status, string $code, string ...$fields): void
    {
        $error = $this->seeAnswer($status)['error'];
        Assert::assertSame($code, $error['code'], $error['message']);
        Assert::assertEqualsCanonicalizing($fields, array_keys($error['fields'] ?? []));
    }

    /** Books through the API and returns the new rental. */
    public function book(string $plateNumber, int $from, int $to, array $extra = []): array
    {
        $this->call('POST /rentals', body: [
            'motorcycle_id' => $this->motorcycle($plateNumber)->id,
            'start_date' => self::day($from),
            'end_date' => self::day($to),
            ...$extra,
        ]);

        return $this->seeAnswer(201);
    }
}
