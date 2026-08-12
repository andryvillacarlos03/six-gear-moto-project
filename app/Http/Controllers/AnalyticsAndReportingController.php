<?php

namespace App\Http\Controllers;

use App\Http\Requests\ExecutiveDashboardRequest;
use App\Http\Requests\MovementAnalysisRequest;
use App\Services\AnalyticsAndReportingServices;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsAndReportingController extends Controller
{
    public function __construct(private readonly AnalyticsAndReportingServices $analytics_and_reporting_services){}

    public function executive_dashboard(ExecutiveDashboardRequest $request): Response {

       return Inertia::render('ExecutiveDashboard', [
           'dashboard' => $this->analytics_and_reporting_services->executiveDashboard($request->range()),
       ]);
    }

    public function low_stock_alerts(): Response {

       $this->authorize('view_reports');

       return Inertia::render('LowStockAlerts', [
           'alerts' => $this->analytics_and_reporting_services->reorderLowStockAlerts(),
       ]);
    }

    public function movement_analysis(MovementAnalysisRequest $request): Response {

       return Inertia::render('MovementAnalysis', $this->analytics_and_reporting_services->movementAnalysis($request->days()));
    }

    public function sales_ledger(Request $request): Response {

       $this->authorize('view_reports');

       $days = (int) $request->integer('days', 90);

       return Inertia::render('SalesLedger', $this->analytics_and_reporting_services->salesLedger($days));
    }
}