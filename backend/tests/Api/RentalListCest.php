<?php

declare(strict_types=1);

namespace app\tests\Api;

use app\models\Rental;
use app\tests\Support\ApiTester;
use Codeception\Attribute\Examples;
use Codeception\Example;
use PHPUnit\Framework\Assert;

final class RentalListCest
{
    public function _before(ApiTester $I): void
    {
        $I->haveDemoData();
    }

    public function clientsOnlySeeTheirOwnRentals(ApiTester $I): void
    {
        $I->amSignedInAs('daniel');

        $I->call('GET /rentals');
        $names = array_column(array_column($I->seeAnswer(200)['items'], 'client'), 'name');
        Assert::assertSame(['Daniel Ong'], array_values(array_unique($names)));

        // Asking for someone else's by id doesn't help.
        $I->call('GET /rentals', ['client_id' => $I->person('priya')->id]);
        Assert::assertSame([], $I->seeAnswer(200)['items']);
    }

    public function someoneElsesRentalLooksLikeItDoesNotExist(ApiTester $I): void
    {
        $theirs = Rental::findOne(['client_id' => $I->person('tom')->id, 'status' => 'reserved']);
        $I->amSignedInAs('daniel');

        $I->call('GET /rentals/{id}', ['id' => $theirs->id]);
        $I->seeError(404, 'not_found');
        $I->call('POST /rentals/{id}/cancel', ['id' => $theirs->id]);
        $I->seeError(404, 'not_found');
        foreach (['999999', '99999999999999999999'] as $id) {
            $I->call('GET /rentals/{id}', ['id' => $id]);
            $I->seeError(404, 'not_found');
        }

        Assert::assertSame('reserved', Rental::findOne($theirs->id)->status);
    }

    #[Examples('check-out')]
    #[Examples('check-in')]
    public function clientsCannotHandOverMotorcycles(ApiTester $I, Example $example): void
    {
        $mine = Rental::findOne(['client_id' => $I->person('daniel')->id]);
        $I->amSignedInAs('daniel');

        $I->call("POST /rentals/{id}/$example[0]", ['id' => $mine->id], ['odometer_km' => 99999, 'fuel_percent' => 50]);

        $I->seeError(403, 'forbidden');
    }

    public function eachPersonIsOnlyOfferedWhatTheyMayDo(ApiTester $I): void
    {
        $active = Rental::findOne(['client_id' => $I->person('daniel')->id, 'status' => Rental::STATUS_ACTIVE])->id;
        $I->amSignedInAs('daniel');
        $reserved = $I->book('MR-1002', 0, 2)['id'];

        foreach (['daniel' => [['cancel'], []], 'marco' => [['check_out', 'cancel'], ['check_in']]] as $name => [$forReserved, $forActive]) {
            $I->amSignedInAs($name);
            $I->call('GET /rentals/{id}', ['id' => $reserved]);
            Assert::assertSame($forReserved, $I->seeAnswer(200)['allowed_actions'], $name);
            $I->call('GET /rentals/{id}', ['id' => $active]);
            Assert::assertSame($forActive, $I->seeAnswer(200)['allowed_actions'], $name);
        }
    }

    #[Examples([], 12)]
    #[Examples(['status' => 'reserved'], 3)]
    #[Examples(['status' => 'active'], 3)]
    #[Examples(['overdue' => 'true'], 1)]
    #[Examples(['overdue' => 'false'], 12)]
    #[Examples(['start_date' => ApiTester::TODAY], 1)]
    #[Examples(['status' => 'active', 'end_date' => ApiTester::TODAY], 1)]
    #[Examples(['status' => 'reserved', 'on' => '2026-03-14'], 0)]
    #[Examples(['status' => 'reserved', 'on' => ApiTester::TODAY], 1)]
    #[Examples(['status' => 'reserved', 'on' => '2026-03-16'], 1)]
    #[Examples(['status' => 'reserved', 'on' => '2026-03-17'], 0)]
    #[Examples(['q' => 'becker'], 4)]
    #[Examples(['q' => 'honda cb500x'], 2)]
    #[Examples(['q' => 'MR-2002'], 1)]
    #[Examples(['q' => '100%'], 0)]
    public function staffCanFilterAllRentals(ApiTester $I, Example $example): void
    {
        $I->amSignedInAs('marco');

        $I->call('GET /rentals', $example[0]);

        Assert::assertSame($example[1], $I->seeAnswer(200)['_meta']['totalCount']);
    }

    public function rentalsCanBeFoundByReference(ApiTester $I): void
    {
        $rental = Rental::findOne(['status' => 'reserved']);
        $I->amSignedInAs('marco');

        $I->call('GET /rentals', ['q' => strtolower($rental->reference)]);

        Assert::assertSame([$rental->id], array_column($I->seeAnswer(200)['items'], 'id'));
    }

    public function whatIsDueFirstCanComeFirst(ApiTester $I): void
    {
        $I->amSignedInAs('marco');

        $I->call('GET /rentals', ['status' => 'active', 'sort' => 'end_date']);

        $rentals = $I->seeAnswer(200)['items'];
        Assert::assertSame(['390 Duke', 'Rebel 500', 'MT-07'], array_column(array_column($rentals, 'motorcycle'), 'model'));
        Assert::assertSame([true, false, false], array_column($rentals, 'is_overdue'));
        Assert::assertSame([2, 0, 0], array_column($rentals, 'late_days'));
    }

    public function wrongFiltersAreExplained(ApiTester $I): void
    {
        $I->amSignedInAs('marco');

        $I->call('GET /rentals', [
            'status' => 'overdue', 'overdue' => 'maybe', 'start_date' => 'today', 'on' => 'today', 'client_id' => 'x', 'sort' => 'id',
        ]);

        $I->seeError(422, 'validation_failed', 'status', 'overdue', 'start_date', 'on', 'client_id', 'sort');
    }
}
