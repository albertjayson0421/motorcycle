<?php

declare(strict_types=1);

namespace app\controllers;

use app\services\DashboardService;

final class DashboardController extends ApiController
{
    public function __construct($id, $module, private readonly DashboardService $dashboard, array $config = [])
    {
        parent::__construct($id, $module, $config);
    }

    protected function access(): array
    {
        return ['summary' => self::ADMIN];
    }

    /** GET /dashboard/summary */
    public function actionSummary(): array
    {
        return $this->dashboard->summary();
    }
}
