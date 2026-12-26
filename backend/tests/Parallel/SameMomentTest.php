<?php

declare(strict_types=1);

namespace app\tests\Parallel;

use app\components\Clock;
use app\models\AccessToken;
use app\models\Handover;
use app\models\Motorcycle;
use app\models\Rental;
use app\models\User;
use app\seeds\DemoData;
use Codeception\Test\Unit;
use DateTimeImmutable;
use RuntimeException;
use Yii;

/**
 * What happens when several people press the same button at the same moment?
 */
final class SameMomentTest extends Unit
{
    private const ADDRESS = '127.0.0.1:8099';
    private const WORKERS = 8;

    /** @var resource|null a web server that uses the test database */
    private $server = null;

    protected function _before(): void
    {
        $this->demoData()->clear();
        $this->demoData()->load();

        // "setsid" gives the server and its workers a process group of their own, so that they can be stopped together.
        $this->server = proc_open(
            ['setsid', PHP_BINARY, '-S', self::ADDRESS, '-t', 'web', 'web/index.php'],
            [1 => ['file', '/dev/null', 'w'], 2 => ['file', '/dev/null', 'w']],
            $pipes,
            dirname(__DIR__, 2),
            ['YII_ENV' => 'test', 'PHP_CLI_SERVER_WORKERS' => (string) self::WORKERS] + getenv(),
        ) ?: null;
        $this->waitForServer();
    }

    protected function _after(): void
    {
        if ($this->server !== null) {
            // 9 is "stop now", and the minus sign means the whole group.
            posix_kill(-proc_get_status($this->server)['pid'], 9);
            proc_close($this->server);
        }
        $this->demoData()->clear();
    }

    public function testOnlyOnePersonGetsTheMotorcycle(): void
    {
        $tokens = [$this->tokenFor('daniel'), $this->tokenFor('priya')];

        // Several motorcycles, so that one lucky round doesn't decide the test.
        foreach (['MR-1001', 'MR-1002', 'MR-3001', 'MR-3002'] as $plateNumber) {
            $motorcycle = Motorcycle::findOne(['plate_number' => $plateNumber]);
            $requests = [];
            for ($i = 0; $i < self::WORKERS; $i++) {
                $requests[] = ['POST', '/rentals', $tokens[$i % 2], [
                    'motorcycle_id' => $motorcycle->id,
                    // Not the same dates, but every pair overlaps on day 10.
                    'start_date' => $this->day(10 - $i),
                    'end_date' => $this->day(11 + $i),
                ]];
            }

            $statuses = $this->sendAtOnce($requests);

            self::assertSame([201 => 1, 409 => self::WORKERS - 1], $statuses, $plateNumber);
            $booked = Rental::find()->where(['motorcycle_id' => $motorcycle->id, 'status' => Rental::STATUS_RESERVED])->count();
            self::assertSame(1, (int) $booked, $plateNumber);
        }
    }

    public function testAMotorcycleLeavesOnlyOnce(): void
    {
        $motorcycle = Motorcycle::findOne(['plate_number' => 'MR-1003']);
        $rental = Rental::findOne(['motorcycle_id' => $motorcycle->id, 'status' => Rental::STATUS_RESERVED]);
        $reading = ['odometer_km' => $motorcycle->odometer_km, 'fuel_percent' => 100];
        [$marco, $lena] = array_map(
            fn(string $name): array => ['POST', "/rentals/$rental->id/check-out", $this->tokenFor($name), $reading],
            ['marco', 'lena'],
        );

        $statuses = $this->sendAtOnce([$marco, $lena, $marco, $lena]);

        self::assertSame([200 => 1, 409 => 3], $statuses);
        self::assertSame(1, (int) Handover::find()->where(['rental_id' => $rental->id])->count());
    }

    public function testAMotorcycleIsNeverRetiredWithARentalAhead(): void
    {
        [$client, $admin] = [$this->tokenFor('daniel'), $this->tokenFor('admin')];

        foreach (['MR-1001', 'MR-1002', 'MR-3001', 'MR-3002'] as $plateNumber) {
            $motorcycle = Motorcycle::findOne(['plate_number' => $plateNumber]);
            $booking = ['POST', '/rentals', $client, [
                'motorcycle_id' => $motorcycle->id, 'start_date' => $this->day(1), 'end_date' => $this->day(2),
            ]];
            $retiring = ['PATCH', "/motorcycles/$motorcycle->id", $admin, ['status' => Motorcycle::STATUS_RETIRED]];

            $statuses = $this->sendAtOnce([$booking, $retiring, $booking, $retiring]);

            // Whoever comes first wins. It is either booked and in service, or retired and not booked.
            $isBooked = Rental::find()->where(['motorcycle_id' => $motorcycle->id, 'status' => Rental::STATUS_RESERVED])->exists();
            $motorcycle->refresh();
            self::assertSame($isBooked ? Motorcycle::STATUS_IN_SERVICE : Motorcycle::STATUS_RETIRED, $motorcycle->status);
            self::assertSame($isBooked ? [201 => 1, 409 => 3] : [200 => 2, 409 => 2], $statuses, $plateNumber);
        }
    }

    public function testAnEmailAddressIsRegisteredOnlyOnce(): void
    {
        $account = ['name' => 'Ana Lima', 'email' => 'ana@example.com', 'phone' => '+1 555 0199', 'password' => 'long-enough'];

        $statuses = $this->sendAtOnce(array_fill(0, 4, ['POST', '/auth/register', null, $account]));

        self::assertSame([201 => 1, 422 => 3], $statuses);
        self::assertSame(1, (int) User::find()->where(['email' => 'ana@example.com'])->count());
    }

    /**
     * Sends all requests together and counts the answers by status.
     * @param list<array{string, string, ?string, array<string, mixed>}> $requests method, path, token and body
     * @return array<int, int>
     */
    private function sendAtOnce(array $requests): array
    {
        $multi = curl_multi_init();
        $handles = [];
        foreach ($requests as [$method, $path, $token, $body]) {
            $handle = curl_init('http://' . self::ADDRESS . '/api/v1' . $path);
            curl_setopt_array($handle, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 20,
                CURLOPT_CUSTOMREQUEST => $method,
                CURLOPT_POSTFIELDS => json_encode($body),
                CURLOPT_HTTPHEADER => ['Content-Type: application/json', ...$token === null ? [] : ["Authorization: Bearer $token"]],
            ]);
            curl_multi_add_handle($multi, $handle);
            $handles[] = $handle;
        }

        do {
            curl_multi_exec($multi, $running);
            curl_multi_select($multi, 0.1);
        } while ($running > 0);

        $statuses = array_count_values(array_map(static fn($handle): int => curl_getinfo($handle, CURLINFO_RESPONSE_CODE), $handles));
        ksort($statuses);

        return $statuses;
    }

    private function waitForServer(): void
    {
        for ($attempt = 0; $attempt < 100; $attempt++) {
            $connection = @stream_socket_client('tcp://' . self::ADDRESS, $code, $message, 0.1);
            if ($connection !== false) {
                fclose($connection);
                return;
            }
            usleep(50_000);
        }

        throw new RuntimeException('The test web server did not start.');
    }

    private function tokenFor(string $name): string
    {
        return AccessToken::issue(User::findOne(['email' => "$name@example.com"]))['token'];
    }

    /** The shop's date a number of days from now. The server runs in real time, so this test does too. */
    private function day(int $offset): string
    {
        $today = Yii::$container->get(Clock::class)->today();

        return new DateTimeImmutable($today)->modify("$offset days")->format('Y-m-d');
    }

    private function demoData(): DemoData
    {
        return Yii::createObject(DemoData::class);
    }
}
