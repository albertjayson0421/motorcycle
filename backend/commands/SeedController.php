<?php

declare(strict_types=1);

namespace app\commands;

use app\seeds\DemoData;
use yii\console\Controller;
use yii\console\ExitCode;

/**
 * Loads the demo data.
 */
final class SeedController extends Controller
{
    public function __construct($id, $module, private readonly DemoData $demoData, array $config = [])
    {
        parent::__construct($id, $module, $config);
    }

    /**
     * Adds demo data to an empty database. Does nothing if there is data already.
     */
    public function actionIndex(): int
    {
        if ($this->demoData->exists()) {
            $this->stdout("The database already has data, so no demo data was added.\n");
            return ExitCode::OK;
        }

        $this->demoData->load();
        $this->stdout("Demo data added.\n");
        return ExitCode::OK;
    }

    /**
     * Deletes everything and loads fresh demo data, with dates counted from today.
     */
    public function actionReset(): int
    {
        $result = $this->actionClear();

        return $result === ExitCode::OK ? $this->actionIndex() : $result;
    }

    /**
     * Deletes everything.
     */
    public function actionClear(): int
    {
        if (YII_ENV_PROD) {
            $this->stderr("This command deletes all data, so it is switched off when YII_ENV is prod.\n");
            return ExitCode::NOPERM;
        }
        if (!$this->confirm('Delete everything in the database?', true)) {
            return ExitCode::UNSPECIFIED_ERROR;
        }

        $this->demoData->clear();
        $this->stdout("Everything was deleted.\n");
        return ExitCode::OK;
    }
}
