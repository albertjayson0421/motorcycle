<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\components\Clock;
use app\tests\Support\ApiTester;
use PHPUnit\Framework\Assert;
use RuntimeException;
use Yii;

final class SystemCest
{
    public function healthSaysTheApiAndDatabaseAreUp(ApiTester $I): void
    {
        $I->sendGet('/health');

        $I->seeResponseCodeIs(200);
        $I->seeResponseContainsJson(['status' => 'ok']);
    }

    public function metaGivesTheShopsDateAndCurrency(ApiTester $I): void
    {
        $clock = Yii::$container->get(Clock::class);

        $I->sendGet('/meta');

        $I->seeResponseCodeIs(200);
        $I->seeResponseContainsJson([
            'today' => $clock->today(),
            'timezone' => $clock->timezone,
            'currency' => Yii::$app->params['currency'],
        ]);
    }

    public function headWorksWhereGetDoes(ApiTester $I): void
    {
        $I->sendHead('/health');
        $I->seeResponseCodeIs(200);

        $I->sendHead('/rentals');
        $I->seeResponseCodeIs(401);
    }

    public function unknownUrlsGetTheStandardErrorShape(ApiTester $I): void
    {
        $I->sendGet('/no-such-thing');

        $I->seeResponseCodeIs(404);
        $I->seeResponseMatchesJsonType(['error' => ['code' => 'string', 'message' => 'string']]);
        $I->seeResponseContainsJson(['error' => ['code' => 'not_found']]);
    }

    public function theDocumentationPageMaySendRequests(ApiTester $I): void
    {
        [$docsPage] = Yii::$app->params['corsOrigins'];

        // Browsers ask first, before they send a request to another origin.
        $I->haveHttpHeader('Origin', $docsPage);
        $I->haveHttpHeader('Access-Control-Request-Method', 'POST');
        $I->haveHttpHeader('Access-Control-Request-Headers', 'authorization,content-type');
        $I->sendOptions('/rentals');
        $I->seeResponseCodeIs(200);
        $I->seeHttpHeader('Access-Control-Allow-Origin', $docsPage);

        // Refusals must be readable too, so the page can show them.
        $I->sendGet('/rentals');
        $I->seeResponseCodeIs(401);
        $I->seeHttpHeader('Access-Control-Allow-Origin', $docsPage);
    }

    public function otherSitesMayNot(ApiTester $I): void
    {
        $I->haveHttpHeader('Origin', 'https://somewhere-else.example');
        $I->sendGet('/meta');

        $I->dontSeeHttpHeader('Access-Control-Allow-Origin');
    }

    public function theApiNeverSetsCookies(ApiTester $I): void
    {
        $I->haveDemoData();
        $I->amSignedInAs('daniel');
        $I->call('GET /auth/me');

        $I->seeAnswer(200);
        $I->dontSeeHttpHeader('Set-Cookie');
    }

    /** The answers hold names and phone numbers, and the computer at the counter is shared. */
    public function browsersDoNotKeepAnswers(ApiTester $I): void
    {
        foreach (['/meta', '/rentals', '/no-such-thing'] as $url) {
            $I->sendGet($url);
            $I->seeHttpHeader('Cache-Control', 'no-store');
        }
    }

    /** Errors go to the container log together with their stack trace. */
    public function stackTracesLeaveOutWhatPeopleTyped(): void
    {
        $fail = static fn(string $password): RuntimeException => new RuntimeException();

        Assert::assertStringNotContainsString('demo-1234', $fail('demo-1234')->getTraceAsString());
    }

    public function browsersGetJsonToo(ApiTester $I): void
    {
        $I->haveHttpHeader('Accept', 'text/html,application/xml;q=0.9');
        $I->sendGet('/health');

        $I->seeHttpHeader('Content-Type', 'application/json; charset=UTF-8');
    }
}
