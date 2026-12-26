<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\tests\Support\ApiTester;
use Codeception\Attribute\Examples;
use Codeception\Example;
use PHPUnit\Framework\Assert;

final class ClientCest
{
    public function _before(ApiTester $I): void
    {
        $I->haveDemoData();
        $I->amSignedInAs('marco');
    }

    #[Examples('', ['Daniel Ong', 'Priya Nair', 'Tom Becker'])]
    #[Examples('beck', ['Tom Becker'])]
    #[Examples('priya@', ['Priya Nair'])]
    #[Examples('0110', ['Daniel Ong'])]
    #[Examples('marco', [])]
    public function agentsFindClientsByNameEmailOrPhone(ApiTester $I, Example $example): void
    {
        $I->call('GET /clients', ['q' => $example[0]]);

        Assert::assertSame($example[1], array_column($I->seeAnswer(200)['items'], 'name'));
    }

    public function walkInClientsNeverGetAPassword(ApiTester $I): void
    {
        $I->call('POST /clients', body: [
            'name' => 'Noor Haddad', 'email' => 'Noor@example.com', 'phone' => '+1 555 0150',
            'password' => 'long-enough', 'role' => 'admin',
        ]);
        $client = $I->seeAnswer(201);
        Assert::assertFalse($client['can_sign_in']);
        Assert::assertSame('noor@example.com', $client['email']);
        Assert::assertSame('client', $I->person('noor')->role);

        $I->book('MR-1002', 1, 2, ['client_id' => $client['id']]);
    }

    public function anEmailCanOnlyBeUsedOnce(ApiTester $I): void
    {
        $I->call('POST /clients', body: ['name' => 'Tom B.', 'email' => 'TOM@example.com', 'phone' => '1']);

        $I->seeError(422, 'validation_failed', 'email');
    }
}
