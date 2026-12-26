<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\models\AccessToken;
use app\models\User;
use app\seeds\DemoData;
use app\tests\Support\ApiTester;
use Codeception\Attribute\Examples;
use Codeception\Example;
use PHPUnit\Framework\Assert;

final class AuthCest
{
    private const NEW_CLIENT = ['name' => 'Ana Lima', 'email' => 'ana@example.com', 'phone' => '+1 555 0199', 'password' => 'long-enough'];

    public function _before(ApiTester $I): void
    {
        $I->haveDemoData();
    }

    public function newClientsAreSignedInStraightAway(ApiTester $I): void
    {
        $I->call('POST /auth/register', body: self::NEW_CLIENT);
        $session = $I->seeAnswer(201);

        $I->haveHttpHeader('Authorization', "Bearer $session[token]");
        $I->call('GET /auth/me');
        Assert::assertSame('ana@example.com', $I->seeAnswer(200)['email']);
    }

    public function nobodyCanRegisterAsAnAdmin(ApiTester $I): void
    {
        $I->call('POST /auth/register', body: [...self::NEW_CLIENT, 'role' => 'admin', 'password_hash' => 'x']);

        Assert::assertSame('client', $I->seeAnswer(201)['user']['role']);
        Assert::assertSame(User::ROLE_CLIENT, $I->person('ana')->role);
        Assert::assertTrue(password_verify('long-enough', (string) $I->person('ana')->password_hash));
    }

    public function registrationSaysWhatIsMissing(ApiTester $I): void
    {
        $I->call('POST /auth/register');

        $I->seeError(422, 'validation_failed', 'name', 'email', 'phone', 'password');
    }

    #[Examples('email', 'not-an-address')]
    #[Examples('email', 'DANIEL@example.com')]
    #[Examples('email', ['a' => 'b'])]
    #[Examples('password', 'short')]
    #[Examples('password', ['long-enough'])]
    #[Examples('name', '   ')]
    public function registrationChecksEachField(ApiTester $I, Example $example): void
    {
        $I->call('POST /auth/register', body: [...self::NEW_CLIENT, $example[0] => $example[1]]);

        $I->seeError(422, 'validation_failed', $example[0]);
    }

    public function passwordsAreNeverCutOffSilently(ApiTester $I): void
    {
        // 36 characters, but 73 bytes: one more than the hash function reads.
        $I->call('POST /auth/register', body: [...self::NEW_CLIENT, 'password' => 'x' . str_repeat('é', 36)]);

        $I->seeError(422, 'validation_failed', 'password');
    }

    public function signingInIgnoresCapitalsAndSpacesInTheEmail(ApiTester $I): void
    {
        $I->call('POST /auth/login', body: ['email' => ' Daniel@Example.com ', 'password' => DemoData::PASSWORD]);

        Assert::assertSame('Daniel Ong', $I->seeAnswer(200)['user']['name']);
    }

    #[Examples('daniel@example.com', 'wrong')]
    #[Examples('nobody@example.com', DemoData::PASSWORD)]
    #[Examples('tom@example.com', DemoData::PASSWORD)]
    public function wrongDetailsAlwaysGetTheSameAnswer(ApiTester $I, Example $example): void
    {
        $I->call('POST /auth/login', body: ['email' => $example[0], 'password' => $example[1]]);

        $I->seeError(401, 'invalid_credentials');
    }

    /** PHP's password functions can't handle a NUL character. That must not tell who has an account. */
    #[Examples('daniel@example.com')]
    #[Examples('nobody@example.com')]
    public function anImpossiblePasswordIsRefusedForEveryone(ApiTester $I, Example $example): void
    {
        $I->call('POST /auth/login', body: ['email' => $example[0], 'password' => "long\0enough"]);

        $I->seeError(422, 'validation_failed', 'password');
    }

    public function deactivatedAgentsLoseAccessAtOnce(ApiTester $I): void
    {
        $I->amSignedInAs('marco');
        User::updateAll(['status' => User::STATUS_INACTIVE], ['email' => 'marco@example.com']);

        $I->call('GET /auth/me');
        $I->seeError(401, 'unauthorized');

        $I->amVisitor();
        $I->call('POST /auth/login', body: ['email' => 'marco@example.com', 'password' => DemoData::PASSWORD]);
        $I->seeError(403, 'account_inactive');
        // Someone who guesses the password wrong doesn't learn that the account exists.
        $I->call('POST /auth/login', body: ['email' => 'marco@example.com', 'password' => 'wrong']);
        $I->seeError(401, 'invalid_credentials');
    }

    public function tokensExpireAfterAWeek(ApiTester $I): void
    {
        $I->amSignedInAs('daniel');

        $I->amOnDay(6);
        $I->call('GET /auth/me');
        $I->seeAnswer(200);

        $I->amOnDay(7);
        $I->call('GET /auth/me');
        $I->seeError(401, 'unauthorized');
    }

    public function anExpiredTokenIsRefusedOnOpenPagesButNotWhenSigningIn(ApiTester $I): void
    {
        $I->haveHttpHeader('Authorization', 'Bearer no-longer-valid');

        $I->call('GET /motorcycles');
        $I->seeError(401, 'unauthorized');

        $I->call('POST /auth/login', body: ['email' => 'daniel@example.com', 'password' => DemoData::PASSWORD]);
        $I->seeAnswer(200);
    }

    public function signingOutEndsOnlyThisSession(ApiTester $I): void
    {
        $phone = AccessToken::issue($I->person('daniel'))['token'];
        $I->amSignedInAs('daniel');

        $I->call('POST /auth/logout');
        $I->seeAnswer(204);
        $I->call('GET /auth/me');
        $I->seeError(401, 'unauthorized');

        $I->haveHttpHeader('Authorization', "Bearer $phone");
        $I->call('GET /auth/me');
        $I->seeAnswer(200);
    }

    public function tokensAreOnlyStoredAsAHash(ApiTester $I): void
    {
        $token = AccessToken::issue($I->person('daniel'))['token'];

        Assert::assertTrue(AccessToken::find()->where(['token_hash' => hash('sha256', $token)])->exists());
        Assert::assertFalse(AccessToken::find()->where(['token_hash' => $token])->exists());
    }
}
