<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\models\AccessToken;
use app\models\Rental;
use app\seeds\DemoData;
use app\tests\Support\ApiTester;
use Codeception\Attribute\Examples;
use Codeception\Example;
use PHPUnit\Framework\Assert;

final class AgentCest
{
    private const NEW_AGENT = ['name' => 'Ines Duarte', 'email' => 'ines@example.com', 'phone' => '+1 555 0103', 'password' => 'long-enough'];

    public function _before(ApiTester $I): void
    {
        $I->haveDemoData();
        $I->amSignedInAs('admin');
    }

    #[Examples([], ['Lena Cruz' => 5, 'Marco Reyes' => 8])]
    #[Examples(['q' => 'marco@'], ['Marco Reyes' => 8])]
    #[Examples(['q' => 'cruz', 'status' => 'active'], ['Lena Cruz' => 5])]
    #[Examples(['status' => 'inactive'], [])]
    #[Examples(['q' => 'daniel'], [])]
    public function theListShowsHowMuchEachAgentDid(ApiTester $I, Example $example): void
    {
        $I->call('GET /agents', $example[0]);

        Assert::assertSame($example[1], array_column($I->seeAnswer(200)['items'], 'handover_count', 'name'));
    }

    public function aWrongFilterIsExplained(ApiTester $I): void
    {
        $I->call('GET /agents', ['status' => 'asleep']);

        $I->seeError(422, 'validation_failed', 'status');
    }

    public function aNewAgentCanStartWork(ApiTester $I): void
    {
        $I->call('POST /agents', body: [...self::NEW_AGENT, 'role' => 'admin', 'status' => 'inactive']);
        $agent = $I->seeAnswer(201);
        Assert::assertSame(['active', 0], [$agent['status'], $agent['handover_count']]);
        Assert::assertSame('agent', $I->person('ines')->role);

        $this->signIn($I, 'ines', 'long-enough');
        $I->book('MR-1002', 0, 1, ['client_id' => $I->person('tom')->id]);
    }

    public function itSaysWhatIsMissing(ApiTester $I): void
    {
        $I->call('POST /agents');

        $I->seeError(422, 'validation_failed', 'name', 'email', 'phone', 'password');
    }

    public function changingDetailsKeepsAnAgentSignedIn(ApiTester $I): void
    {
        $token = $this->tokenOf($I, 'marco');
        $id = $I->person('marco')->id;

        $I->call('PATCH /agents/{id}', ['id' => $id], ['phone' => '+1 555 0177', 'password' => null]);
        $agent = $I->seeAnswer(200);
        Assert::assertSame(['Marco Reyes', '+1 555 0177', 8], [$agent['name'], $agent['phone'], $agent['handover_count']]);

        $I->haveHttpHeader('Authorization', "Bearer $token");
        $I->call('GET /auth/me');
        Assert::assertSame('+1 555 0177', $I->seeAnswer(200)['phone']);
    }

    #[Examples('name', '')]
    #[Examples('email', 'daniel@example.com')]
    #[Examples('phone', null)]
    #[Examples('password', '')]
    #[Examples('password', 'short')]
    public function eachChangeIsChecked(ApiTester $I, Example $example): void
    {
        $I->call('PATCH /agents/{id}', ['id' => $I->person('marco')->id], [$example[0] => $example[1]]);

        $I->seeError(422, 'validation_failed', $example[0]);
        $this->signIn($I, 'marco', DemoData::PASSWORD);
    }

    public function aNewPasswordEndsEverySession(ApiTester $I): void
    {
        $tokens = [$this->tokenOf($I, 'marco'), $this->tokenOf($I, 'marco')];
        $lena = $this->tokenOf($I, 'lena');

        $I->call('PATCH /agents/{id}', ['id' => $I->person('marco')->id], ['password' => 'a-new-password']);
        $I->seeAnswer(200);

        foreach ($tokens as $token) {
            $this->seeToken($I, $token, works: false);
        }
        $this->seeToken($I, $lena, works: true);
        $I->call('POST /auth/login', body: ['email' => 'marco@example.com', 'password' => DemoData::PASSWORD]);
        $I->seeError(401, 'invalid_credentials');
        $this->signIn($I, 'marco', 'a-new-password');
    }

    public function aDeactivatedAgentIsOutAtOnceButTheirWorkStays(ApiTester $I): void
    {
        $token = $this->tokenOf($I, 'marco');
        $id = $I->person('marco')->id;

        $I->call('POST /agents/{id}/deactivate', ['id' => $id]);
        $agent = $I->seeAnswer(200);
        Assert::assertSame(['inactive', 8], [$agent['status'], $agent['handover_count']]);
        $rental = Rental::findOne(['motorcycle_id' => $I->motorcycle('MR-2001')->id]);
        $I->call('GET /rentals/{id}', ['id' => $rental->id]);
        Assert::assertSame('Marco Reyes', $I->seeAnswer(200)['check_out']['recorded_by']['name']);

        $this->seeToken($I, $token, works: false);
        $I->amVisitor();
        $I->call('POST /auth/login', body: ['email' => 'marco@example.com', 'password' => DemoData::PASSWORD]);
        $I->seeError(403, 'account_inactive');

        $I->amSignedInAs('admin');
        $I->call('POST /agents/{id}/activate', ['id' => $id]);
        Assert::assertSame('active', $I->seeAnswer(200)['status']);
        // Being active again brings back the account, not the old session.
        $this->seeToken($I, $token, works: false);
        $this->signIn($I, 'marco', DemoData::PASSWORD);
    }

    #[Examples('daniel')]
    #[Examples('admin')]
    public function clientsAndAdminsAreNotAgents(ApiTester $I, Example $example): void
    {
        $id = $I->person($example[0])->id;

        foreach (['GET /agents/{id}', 'PATCH /agents/{id}', 'POST /agents/{id}/deactivate', 'POST /agents/{id}/activate'] as $operation) {
            $I->call($operation, ['id' => $id], $operation === 'PATCH /agents/{id}' ? ['password' => 'stolen-account'] : []);
            $I->seeError(404, 'not_found');
        }
    }

    private function tokenOf(ApiTester $I, string $name): string
    {
        return AccessToken::issue($I->person($name))['token'];
    }

    private function seeToken(ApiTester $I, string $token, bool $works): void
    {
        $I->haveHttpHeader('Authorization', "Bearer $token");
        $I->call('GET /auth/me');
        $works ? $I->seeAnswer(200) : $I->seeError(401, 'unauthorized');
    }

    private function signIn(ApiTester $I, string $name, string $password): void
    {
        $I->amVisitor();
        $I->call('POST /auth/login', body: ['email' => "$name@example.com", 'password' => $password]);
        $I->haveHttpHeader('Authorization', 'Bearer ' . $I->seeAnswer(200)['token']);
    }
}
