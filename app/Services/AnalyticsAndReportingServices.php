<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SalesReturn;
use App\Models\SalesReturnItem;
use App\Models\Stock;
use App\Models\StockAdjustment;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AnalyticsAndReportingServices
{
    public const RANGES = ['7d', '30d', 'qtd', 'ytd'];
    public const DEFAULT_RANGE = '30d';
    protected const CRITICAL_RATIO = 0.3;
    protected const WATCH_RATIO = 1.25;
    protected const DEFAULT_LEAD_TIME_DAYS = 7;
    protected const USAGE_WINDOW_DAYS = 30;

    public function executiveDashboard(string $range): array {

        $range = in_array($range, self::RANGES, true) ? $range : self::DEFAULT_RANGE;

        [$start, $end] = $this->resolvePeriod($range);
        [$prevStart, $prevEnd] = $this->resolvePreviousPeriod($start, $end);

        return [
                    'range'         => $range,
                    'range_label'   => $start->format('M j').' – '.$end->format('M j, Y'),
                    'kpis'          => $this->buildKpis($start, $end, $prevStart, $prevEnd),
                    'revenue_trend' => $this->buildRevenueTrend()['values'],
                    'trend_labels'  => $this->buildRevenueTrend()['labels'],
                    'categories'    => $this->buildCategoryBreakdown($start, $end),
                    'top_parts'     => $this->buildTopParts($start, $end),
                    'activity'      => $this->buildActivityFeed(),
                ];
    }

    /**
     * @return array{0: Carbon, 1: Carbon} [start, end] for the given range key, inclusive.
     */
    protected function resolvePeriod(string $range): array {

        $now = Carbon::now();

        return match ($range) {
            '7d' => [$now->copy()->subDays(6)->startOfDay(), $now->copy()->endOfDay()],
            'qtd' => [$now->copy()->firstOfQuarter(), $now->copy()->endOfDay()],
            'ytd' => [$now->copy()->startOfYear(), $now->copy()->endOfDay()],
            default => [$now->copy()->subDays(29)->startOfDay(), $now->copy()->endOfDay()],
        };
    }

    /**
     * The immediately preceding period of the same length — used as the
     * comparison baseline for every KPI delta.
     *
     * @return array{0: Carbon, 1: Carbon} [start, end]
     */
    protected function resolvePreviousPeriod(Carbon $start, Carbon $end): array {

        $lengthInDays = $start->diffInDays($end) + 1;

        $prevEnd = $start->copy()->subSecond();
        $prevStart = $prevEnd->copy()->subDays($lengthInDays - 1)->startOfDay();

        return [$prevStart, $prevEnd];
    }

    protected function buildKpis(Carbon $start, Carbon $end, Carbon $prevStart, Carbon $prevEnd): array {

        $revenue = $this->completedSalesQuery($start, $end)->sum('total');
        $prevRevenue = $this->completedSalesQuery($prevStart, $prevEnd)->sum('total');

        $ordersFulfilled = $this->completedSalesQuery($start, $end)->count();
        $prevOrdersFulfilled = $this->completedSalesQuery($prevStart, $prevEnd)->count();

        $openPos = PurchaseOrder::query()
                                ->whereIn('status', [PurchaseOrder::STATUS_ORDERED, PurchaseOrder::STATUS_PARTIALLY_RECEIVED])
                                ->count();
        $openPosOpenedThisPeriod = PurchaseOrder::query()
                                                ->whereIn('status', [PurchaseOrder::STATUS_ORDERED, PurchaseOrder::STATUS_PARTIALLY_RECEIVED])
                                                ->whereBetween('order_date', [$start, $end])
                                                ->count();
        $openPosOpenedPrevPeriod = PurchaseOrder::query()
                                                ->whereIn('status', [PurchaseOrder::STATUS_ORDERED, PurchaseOrder::STATUS_PARTIALLY_RECEIVED])
                                                ->whereBetween('order_date', [$prevStart, $prevEnd])
                                                ->count();

        $lowStockNow = $this->lowStockCount();
        $lowStockAsOfPrevEnd = $this->lowStockCountAsOf($prevEnd);

        return [
                    'revenue'          => (float) $revenue,
                    'revenue_delta'    => $this->percentChange((float) $prevRevenue, (float) $revenue),
                    'orders_fulfilled' => (int) $ordersFulfilled,
                    'orders_delta'     => $this->percentChange((float) $prevOrdersFulfilled, (float) $ordersFulfilled),
                    'open_pos'         => (int) $openPos,
                    'open_pos_delta'   => $this->percentChange((float) $openPosOpenedPrevPeriod, (float) $openPosOpenedThisPeriod),
                    'low_stock'        => (int) $lowStockNow,
                    'low_stock_delta'  => $this->percentChange((float) $lowStockAsOfPrevEnd, (float) $lowStockNow),
                ];
    }

    protected function completedSalesQuery(Carbon $start, Carbon $end){

        return Sale::query()
            ->where('status', Sale::STATUS_COMPLETED)
            ->whereBetween('created_at', [$start, $end]);
    }

    protected function lowStockCount(): int {

        return Stock::query()
                    ->where('quantity', '>', 0)
                    ->whereColumn('quantity', '<=', 'reorder_point')
                    ->count();
    }

    protected function lowStockCountAsOf(Carbon $asOf): int {

        $stocks = Stock::query()->select('id', 'reorder_point')->get();

        if ($stocks->isEmpty()) {
            return 0;
        }

        /** @var Collection $latestQuantityByStock */
        $latestQuantityByStock = StockAdjustment::query()
                                                ->whereIn('stock_id', $stocks->pluck('id'))
                                                ->where('created_at', '<=', $asOf)
                                                ->orderBy('created_at')
                                                ->get(['stock_id', 'quantity_after'])
                                                ->groupBy('stock_id')
                                                ->map(fn (Collection $group) => $group->last()->quantity_after);

        $count = 0;

        foreach ($stocks as $stock) {
            $quantity = $latestQuantityByStock->get($stock->id);

            if ($quantity === null) {
                continue;
            }

            if ($quantity > 0 && $quantity <= $stock->reorder_point) {
                $count++;
            }
        }

        return $count;
    }

    protected function percentChange(float $previous, float $current): float {

        if ($previous == 0.0) {
            return $current == 0.0 ? 0.0 : 100.0;
        }

        return round((($current - $previous) / $previous) * 100, 1);
    }

    /**
     * Revenue for each of the last 12 calendar weeks. Independent of the
     * selected KPI range — the panel is a fixed rolling trend, matching
     * its "last 12 weeks" subtitle.
     *
     * @return array{values: array<int, float>, labels: array<int, string>}
     */
    protected function buildRevenueTrend(): array {

        $now = Carbon::now();
        $values = [];
        $labels = [];

        for ($i = 11; $i >= 0; $i--) {
            $weekStart = $now->copy()->subWeeks($i)->startOfWeek();
            $weekEnd = $weekStart->copy()->endOfWeek();

            $values[] = (float) $this->completedSalesQuery($weekStart, $weekEnd)->sum('total');
            $labels[] = $weekStart->format('n/j');
        }

        return ['values' => $values, 'labels' => $labels];
    }

    protected function buildCategoryBreakdown(Carbon $start, Carbon $end): array {

        $rows = DB::table('sale_items')
                    ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                    ->join('part_variants', 'part_variants.id', '=', 'sale_items.part_variant_id')
                    ->join('parts', 'parts.id', '=', 'part_variants.part_id')
                    ->join('categories', 'categories.id', '=', 'parts.category_id')
                    ->where('sales.status', Sale::STATUS_COMPLETED)
                    ->whereBetween('sales.created_at', [$start, $end])
                    ->groupBy('categories.id', 'categories.name')
                    ->orderByDesc('value')
                    ->limit(6)
                    ->get(['categories.name as name', DB::raw('SUM(sale_items.line_total) as value')]);

        $total = (float) $rows->sum('value');

        return $rows->map(fn ($row) => [
            'name'  => $row->name,
            'value' => (float) $row->value,
            'share' => $total > 0 ? (int) round(((float) $row->value / $total) * 100) : 0,
        ])->values()->all();
    }

    protected function buildTopParts(Carbon $start, Carbon $end): array {

        $rows = DB::table('sale_items')
                    ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
                    ->where('sales.status', Sale::STATUS_COMPLETED)
                    ->whereBetween('sales.created_at', [$start, $end])
                    ->groupBy('sale_items.sku_snapshot', 'sale_items.name_snapshot')
                    ->orderByDesc('value')
                    ->limit(5)
                    ->get([
                        'sale_items.name_snapshot as part_name',
                        'sale_items.sku_snapshot as sku',
                        DB::raw('SUM(sale_items.quantity) as units'),
                        DB::raw('SUM(sale_items.line_total) as value'),
                    ]);

        return $rows->map(fn ($row) => [
                                'part_name' => $row->part_name,
                                'sku'       => $row->sku,
                                'units'     => (int) $row->units,
                                'value'     => (float) $row->value,
                            ])->values()->all();
    }


    protected function buildActivityFeed(int $limit = 8): array {

        return ActivityLog::query()
                            ->with('causer', 'subject')
                            ->latest()
                            ->limit($limit)
                            ->get()
                            ->map(fn (ActivityLog $log) => [
                                'icon' => $this->activityIcon($log),
                                'text' => $log->formatted_message,
                                'time' => $log->created_at?->diffForHumans() ?? '',
                            ])
                            ->values()
                            ->all();
    }

    protected function activityIcon(ActivityLog $log): string {

        $subjectType = $log->subject_type ? class_basename($log->subject_type) : null;
        $description = Str::lower((string) $log->description);

        if ($subjectType === 'ReturnToVendor' || $subjectType === 'ReturnToVendorItem') {
            return 'return';
        }

        if ($subjectType === 'StockAdjustment' || Str::contains($description, ['low', 'damage', 'reject'])) {
            return 'alert';
        }

        if (Str::contains($description, ['approved', 'completed'])) {
            return 'approve';
        }

        return 'truck';
    }

    public function reorderLowStockAlerts(): array {

        $stocks = Stock::query()
                        ->with(['variant.part.supplier'])
                        ->where('reorder_point', '>', 0)
                        ->get();

        $alerts = [];

        foreach ($stocks as $stock) {
            $urgency = $this->classifyStockUrgency($stock);

            if ($urgency === null || ! $stock->variant) {
                continue;
            }

            $variant = $stock->variant;
            $part = $variant->part;

            $avgDailyUsage = $this->averageDailyUsage($stock);
            $leadTimeDays = $this->leadTimeDaysFor($part);
            $suggestedQty = $this->suggestedReorderQuantity($stock, $avgDailyUsage, $leadTimeDays);

            $alerts[] = [
                            'id'              => $stock->id,
                            'part_name'       => $variant->display_name,
                            'sku'             => $variant->sku,
                            'supplier_name'   => $part?->supplier?->name ?? 'Unassigned',
                            'on_hand'         => (int) $stock->quantity,
                            'reorder_point'   => (int) $stock->reorder_point,
                            'avg_daily_usage' => $avgDailyUsage,
                            'unit_cost'       => (float) $variant->cost_price,
                            'urgency'         => $urgency,
                            'suggested_qty'   => $suggestedQty,
                            'last_ordered'    => $this->lastOrderedDate($variant->id),
                            'lead_time_days'  => $leadTimeDays,
                            'history'         => $this->stockHistory($stock->id),
                        ];
        }

        usort($alerts, fn ($a, $b) => $this->urgencyRank($a['urgency']) <=> $this->urgencyRank($b['urgency']));

        return $alerts;
    }

    protected function classifyStockUrgency(Stock $stock): ?string {

        if ($stock->reorder_point <= 0) {
            return null;
        }

        $ratio = $stock->quantity / $stock->reorder_point;

        if ($stock->quantity <= 0 || $ratio <= self::CRITICAL_RATIO) {
            return 'critical';
        }

        if ($ratio <= 1.0) {
            return 'low';
        }

        if ($ratio <= self::WATCH_RATIO) {
            return 'watch';
        }

        return null;
    }

    protected function urgencyRank(string $urgency): int {
        return match ($urgency) {
            'critical' => 0,
            'low' => 1,
            'watch' => 2,
            default => 3,
        };
    }

    protected function averageDailyUsage(Stock $stock): float {

        $totalSold = StockAdjustment::query()
                                    ->where('stock_id', $stock->id)
                                    ->where('reason', StockAdjustment::REASON_POS_SALE)
                                    ->where('created_at', '>=', Carbon::now()->subDays(self::USAGE_WINDOW_DAYS))
                                    ->sum('quantity_change');

        return round(abs((float) $totalSold) / self::USAGE_WINDOW_DAYS, 1);
    }

    protected function leadTimeDaysFor(?object $part): int {
    
        return self::DEFAULT_LEAD_TIME_DAYS;
    }

    protected function suggestedReorderQuantity(Stock $stock, float $avgDailyUsage, int $leadTimeDays): int {
        $target = ($avgDailyUsage * $leadTimeDays) + ($stock->reorder_point * 2);

        return (int) max(0, ceil($target - $stock->quantity));
    }

    protected function lastOrderedDate(string $partVariantId): ?string {

        $date = PurchaseOrderItem::query()
                                ->join('purchase_orders', 'purchase_orders.id', '=', 'purchase_order_items.purchase_order_id')
                                ->where('purchase_order_items.part_variant_id', $partVariantId)
                                ->max('purchase_orders.order_date');

        return $date ? Carbon::parse($date)->toDateString() : null;
    }

    protected function stockHistory(string $stockId, int $limit = 6): array {

        return StockAdjustment::query()
                                ->where('stock_id', $stockId)
                                ->latest()
                                ->limit($limit)
                                ->get()
                                ->map(fn (StockAdjustment $adjustment) => [
                                    'date' => $adjustment->created_at?->toDateString(),
                                    'change' => (int) $adjustment->quantity_change,
                                    'note' => $adjustment->notes ?: $this->reasonLabel($adjustment->reason),
                                ])
                                ->values()
                                ->all();
    }

    protected function reasonLabel(string $reason): string {

        return match ($reason) {
            StockAdjustment::REASON_PURCHASE_RECEIPT => 'Purchase receipt',
            StockAdjustment::REASON_POS_SALE => 'Sold',
            StockAdjustment::REASON_MANUAL_COUNT => 'Manual count adjustment',
            StockAdjustment::REASON_RETURN => 'Customer return',
            StockAdjustment::REASON_DAMAGE => 'Damage write-off',
            default => Str::of($reason)->replace('_', ' ')->ucfirst()->toString(),
        };
    }

    /**
     * Recent stock-adjustment ledger entries plus a 14-day movement
     * volume trend.
     *
     * @param  int  $days  How far back to pull individual ledger rows.
     *                     The trend panel is always a fixed last-14-days
     *                     regardless of this, matching its subtitle.
     */
    public function movementAnalysis(int $days): array {

        $since = Carbon::now()->subDays($days)->startOfDay();

        $adjustments = StockAdjustment::query()
                                        ->with('stock.variant')
                                        ->where('created_at', '>=', $since)
                                        ->latest()
                                        ->limit(300)
                                        ->get();

        $movements = $adjustments->map(fn (StockAdjustment $adjustment) => [
            'id' => $adjustment->id,
            'date' => $adjustment->created_at?->toDateString(),
            'type' => $this->movementType($adjustment->reason),
            'part_name' => $adjustment->stock?->variant?->display_name ?? '(part removed)',
            'sku' => $adjustment->stock?->variant?->sku ?? '—',
            'qty' => (int) $adjustment->quantity_change,
            'warehouse' => 'Main Warehouse',
            'reference' => $adjustment->notes
                ?: $this->reasonLabel($adjustment->reason).' — '.Str::upper(substr($adjustment->id, 0, 8)),
            'balance_after' => (int) $adjustment->quantity_after,
        ])->values()->all();

        return [
                    'movements' => $movements,
                    'trend'     => $this->movementTrend(14),
                ];
    }

    protected function movementType(string $reason): string {
        return match ($reason) {
            StockAdjustment::REASON_PURCHASE_RECEIPT, StockAdjustment::REASON_RETURN => 'in',
            StockAdjustment::REASON_POS_SALE => 'out',
            default => 'adjustment',
        };
    }

    protected function movementTrend(int $days): array {
        $since = Carbon::now()->subDays($days - 1)->startOfDay();

        $byDate = StockAdjustment::query()
                                ->where('created_at', '>=', $since)
                                ->get(['created_at', 'quantity_change'])
                                ->groupBy(fn (StockAdjustment $row) => $row->created_at->toDateString())
                                ->map(fn (Collection $rows) => $rows->sum(fn (StockAdjustment $row) => abs($row->quantity_change)));

        $values = [];

        for ($i = $days - 1; $i >= 0; $i--) {
            $date = Carbon::now()->subDays($i)->toDateString();
            $values[] = (int) ($byDate->get($date) ?? 0);
        }

        return $values;
    }

    // -----------------------------------------------------------------
    // SALES LEDGER
    // -----------------------------------------------------------------

    protected const SALES_LEDGER_DEFAULT_DAYS = 90;

    protected const SALES_LEDGER_LIMIT = 500;

    public function salesLedger(int $days = self::SALES_LEDGER_DEFAULT_DAYS): array {

        $days = $days > 0 ? $days : self::SALES_LEDGER_DEFAULT_DAYS;
        $since = Carbon::now()->subDays($days)->startOfDay();

        $sales = Sale::query()
                        ->with(['user', 'items', 'salesReturns.items'])
                        ->where('created_at', '>=', $since)
                        ->latest()
                        ->limit(self::SALES_LEDGER_LIMIT)
                        ->get();

        return [
                    'days'    => $days,
                    'stats'   => $this->buildSalesLedgerStats($sales),
                    'ledgers' => $sales->map(fn (Sale $sale) => $this->formatSaleForLedger($sale))->values()->all(),
                ];
    }

    protected function buildSalesLedgerStats(Collection $sales): array {

        $completed = $sales->where('status', Sale::STATUS_COMPLETED);

        $totalRefunded = $sales
                            ->flatMap(fn (Sale $sale) => $sale->salesReturns)
                            ->where('status', SalesReturn::STATUS_COMPLETED)
                            ->sum('refund_amount');

        return [
                    'total_sales'       => (float) $completed->sum('total'),
                    'transaction_count' => $completed->count(),
                    'voided_count'      => $sales->where('status', Sale::STATUS_VOIDED)->count(),
                    'total_refunded'    => (float) $totalRefunded,
                ];
    }

    protected function formatSaleForLedger(Sale $sale): array {
        
        return [
            'id' => $sale->id,
            'or_number' => $sale->or_number,
            'cashier_name' => $sale->user?->name ?? 'Unknown',
            'date' => $sale->created_at?->toDateString(),
            'time' => $sale->created_at?->format('g:i A'),
            'payment_method' => $sale->payment_method,
            'status' => $sale->status,
            'subtotal' => (float) $sale->subtotal,
            'discount_pct' => (float) $sale->discount_pct,
            'discount_amount' => (float) $sale->discount_amount,
            'tax_amount' => (float) $sale->tax_amount,
            'total' => (float) $sale->total,
            'amount_tendered' => (float) $sale->amount_tendered,
            'change_amount' => (float) $sale->change_amount,
            'items' => $sale->items->map(fn (SaleItem $item) => [
                'id' => $item->id,
                'part_name' => $item->name_snapshot,
                'sku' => $item->sku_snapshot,
                'qty' => (int) $item->quantity,
                'unit_price' => (float) $item->unit_price,
                'line_total' => (float) $item->line_total,
            ])->values()->all(),
            'returns' => $sale->salesReturns->map(fn (SalesReturn $return) => [
                'id' => $return->id,
                'rma_number' => $return->rma_number,
                'date' => $return->created_at?->toDateString(),
                'refund_method' => $return->refund_method,
                'refund_amount' => (float) $return->refund_amount,
                'status' => $return->status,
                'items' => $return->items->map(fn (SalesReturnItem $item) => [
                    'part_name' => $item->name_snapshot,
                    'sku' => $item->sku_snapshot,
                    'qty' => (int) $item->quantity,
                    'unit_price' => (float) $item->unit_price,
                    'line_total' => (float) $item->line_total,
                    'reason' => $item->reason,
                ])->values()->all(),
            ])->values()->all(),
        ];
    }
}