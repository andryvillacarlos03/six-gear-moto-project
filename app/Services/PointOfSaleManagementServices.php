<?php

namespace App\Services;

use App\Models\Category;
use App\Models\PartVariant;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SalesReturn;
use App\Models\SalesReturnItem;
use App\Models\StockAdjustment;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Helper\Auditor;

class PointOfSaleManagementServices
{

    private const TAX_RATE = 0.12;
    private const RECEIPTS_PER_PAGE = 20;
    private const PRODUCTS_PER_PAGE = 24;

    public function searchSellableProducts(array $filters = []): LengthAwarePaginator {

        $query = PartVariant::query()
            ->with(['part.category', 'stock'])
            ->where('is_active', true)
            ->whereHas('part', fn ($q) => $q->where('is_active', true));

        if (! empty($filters['q'])) {
            $search = $filters['q'];

            $query->where(function ($q) use ($search) {
                $q->where('sku', 'like', "%{$search}%")
                    ->orWhere('barcode', $search)
                    ->orWhereHas('part', fn ($p) => $p->where('name', 'like', "%{$search}%"));
            });
        }

        if (! empty($filters['category']) && $filters['category'] !== 'All') {
            $category = $filters['category'];
            $query->whereHas('part.category', fn ($q) => $q->where('name', $category));
        }

        $query->orderBy('sku')->orderBy('id');

        return $query
            ->paginate(self::PRODUCTS_PER_PAGE)
            ->withQueryString()
            ->through(fn (PartVariant $variant) => $this->shapeProduct($variant));
    }

    public function findProductByBarcode(string $barcode): ?array {

        $variant = PartVariant::query()
                                ->with(['part.category', 'stock'])
                                ->where('is_active', true)
                                ->where('barcode', $barcode)
                                ->whereHas('part', fn ($q) => $q->where('is_active', true))
                                ->first();

        return $variant ? $this->shapeProduct($variant) : null;
    }

    private function shapeProduct(PartVariant $variant): array {

        return [
                    'id'       => $variant->id,
                    'name'     => $variant->display_name,
                    'sku'      => $variant->sku,
                    'barcode'  => $variant->barcode,
                    'price'    => (float) $variant->selling_price,
                    'stock'    => $variant->stock?->quantity ?? 0,
                    'category' => $variant->part?->category?->name ?? 'Uncategorized',
                ];
    }

    public function getCategoryOptions(): array {
        $names = Category::query()
                        ->where('is_active', true)
                        ->orderBy('sort_order')
                        ->pluck('name')
                        ->all();

        return array_values(array_unique(array_merge(['All'], $names)));
    }

    public function checkout(array $data, ?string $userId = null): Sale {

        return DB::transaction(function () use ($data, $userId) {
            $discountPct = (float) ($data['discount_pct'] ?? 0);
            $paymentMethod = $data['payment_method'];

            $variantIds = collect($data['items'])->pluck('part_variant_id')->all();
            $variants = PartVariant::query()
                ->with('stock')
                ->whereIn('id', $variantIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $subtotal = 0.0;
            $lines = [];

            foreach ($data['items'] as $requested) {
                /** @var PartVariant|null $variant */
                $variant = $variants->get($requested['part_variant_id']);

                if (! $variant || ! $variant->is_active) {
                    throw ValidationException::withMessages([
                        'items' => 'One of the items in the cart is no longer available.',
                    ]);
                }

                $stock = $variant->stock;
                $available = $stock->quantity ?? 0;

                if ($requested['quantity'] > $available) {
                    throw ValidationException::withMessages([
                        'items' => "Only {$available} unit(s) of \"{$variant->display_name}\" left in stock.",
                    ]);
                }

                $unitPrice = (float) $variant->selling_price;
                $lineTotal = round($unitPrice * $requested['quantity'], 2);
                $subtotal += $lineTotal;

                $lines[] = [
                    'variant' => $variant,
                    'stock' => $stock,
                    'quantity' => $requested['quantity'],
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                ];
            }

            $subtotal = round($subtotal, 2);
            $discountAmount = round($subtotal * ($discountPct / 100), 2);
            $netAmount = $subtotal - $discountAmount;
            
            $taxAmount = round($netAmount - ($netAmount / (1 + self::TAX_RATE)), 2);
            $total = round($netAmount, 2);

            $amountTendered = $paymentMethod === Sale::PAYMENT_CASH
                ? (float) ($data['amount_tendered'] ?? 0)
                : $total;

            if ($paymentMethod === Sale::PAYMENT_CASH && $amountTendered < $total) {
                throw ValidationException::withMessages([
                    'amount_tendered' => 'Amount tendered is less than the total due.',
                ]);
            }

            $changeAmount = $paymentMethod === Sale::PAYMENT_CASH
                ? round($amountTendered - $total, 2)
                : 0.0;

          $sale = Sale::create([
                                    'or_number'       => $this->generateOrNumber(),
                                    'user_id'         => $userId,
                                    'subtotal'        => $subtotal,
                                    'discount_pct'    => $discountPct,
                                    'discount_amount' => $discountAmount,
                                    'tax_amount'      => $taxAmount,
                                    'total'           => $total,
                                    'payment_method'  => $paymentMethod,
                                    'amount_tendered' => $amountTendered,
                                    'change_amount'   => $changeAmount,
                                    'status'          => Sale::STATUS_COMPLETED,
                                ]);

            foreach ($lines as $line) {

                SaleItem::create([
                                    'sale_id'         => $sale->id,
                                    'part_variant_id' => $line['variant']->id,
                                    'name_snapshot'   => $line['variant']->display_name,
                                    'sku_snapshot'    => $line['variant']->sku,
                                    'unit_price'      => $line['unit_price'],
                                    'quantity'        => $line['quantity'],
                                    'line_total'      => $line['line_total'],
                                ]);

                StockAdjustment::apply(
                    stock: $line['stock'],
                    quantityChange: -$line['quantity'],
                    reason: StockAdjustment::REASON_POS_SALE,
                    notes: "Sale {$sale->or_number}",
                    userId: $userId,
                );
            }

            Auditor::created($sale);

            return $sale->load('items', 'user');
        });
    }

    private function generateOrNumber(): string {
        $today = now();
        $sequence = Sale::whereDate('created_at', $today->toDateString())->count() + 1;

        return sprintf('OR-%s-%03d', $today->format('Ymd'), $sequence);
    }

    public function formatSaleForReceipt(Sale $sale): array {

        return [
            'or_number' => $sale->or_number,
            'date' => $sale->created_at->toDateString(),
            'cashier' => $sale->user?->name ?? 'Cashier',
            'items' => $sale->items->map(fn (SaleItem $item) => [
                'id' => $item->part_variant_id,
                'name' => $item->name_snapshot,
                'sku' => $item->sku_snapshot,
                'price' => (float) $item->unit_price,
                'qty' => $item->quantity,
            ])->all(),
            'subtotal' => (float) $sale->subtotal,
            'discountPct' => (float) $sale->discount_pct,
            'discountAmount' => (float) $sale->discount_amount,
            'tax' => (float) $sale->tax_amount,
            'total' => (float) $sale->total,
            'paymentMethod' => $sale->payment_method,
            'tendered' => (float) $sale->amount_tendered,
            'change' => (float) $sale->change_amount,
        ];
    }

    public function searchReceipts(array $filters = []): LengthAwarePaginator {

        $query = Sale::query()
                        ->where('status', Sale::STATUS_COMPLETED)
                        ->with('user');

        if (! empty($filters['q'])) {
            $query->where('or_number', 'like', '%'.$filters['q'].'%');
        }

        match ($filters['date_range'] ?? 'all') {
            'today' => $query->whereDate('created_at', now()->toDateString()),
            '7d' => $query->where('created_at', '>=', now()->subDays(7)),
            '30d' => $query->where('created_at', '>=', now()->subDays(30)),
            default => null,
        };

        if (($filters['payment_method'] ?? 'all') !== 'all') {
            $query->where('payment_method', $filters['payment_method']);
        }

        match ($filters['sort'] ?? 'newest') {
            'oldest' => $query->oldest('created_at'),
            'highest' => $query->orderByDesc('total'),
            default => $query->latest('created_at'),
        };

        $query->orderBy('id');

        return $query
                    ->paginate(self::RECEIPTS_PER_PAGE)
                    ->withQueryString()
                    ->through(fn (Sale $sale) => [
                        'id' => $sale->id,
                        'or_number' => $sale->or_number,
                        'date' => $sale->created_at->toDateString(),
                        'cashier' => $sale->user?->fullName ?? 'Cashier',
                        'total' => (float) $sale->total,
                        'payment_method' => $sale->payment_method,
                    ]);
    }


    public function getReceiptForReturn(string $saleId): array {

        $sale = Sale::query()
                    ->with(['items.returnItems', 'user'])
                    ->findOrFail($saleId);

        return [
            'id' => $sale->id,
            'or_number' => $sale->or_number,
            'date' => $sale->created_at->toDateString(),
            'cashier' => $sale->user?->first_name ?? 'Cashier',
            'total' => (float) $sale->total,
            'items' => $sale->items->map(function (SaleItem $item) {
                $returnedQty = (int) $item->returnItems->sum('quantity');

                return [
                    'sale_item_id' => $item->id,
                    'part_variant_id' => $item->part_variant_id,
                    'name' => $item->name_snapshot,
                    'sku' => $item->sku_snapshot,
                    'price' => (float) $item->unit_price,
                    'qty_purchased' => $item->quantity,
                    'qty_returned' => $returnedQty,
                    'qty_returnable' => max(0, $item->quantity - $returnedQty),
                ];
            })->values(),
        ];
    }

    public function processReturn(array $data, ?string $userId = null): SalesReturn {
        
        return DB::transaction(function () use ($data, $userId) {
            $sale = Sale::query()->findOrFail($data['sale_id']);

            $saleItemIds = collect($data['items'])->pluck('sale_item_id')->all();

            $saleItems = SaleItem::query()
                                    ->with(['returnItems', 'partVariant.stock'])
                                    ->whereIn('id', $saleItemIds)
                                    ->where('sale_id', $sale->id)
                                    ->lockForUpdate()
                                    ->get()
                                    ->keyBy('id');

            $refundAmount = 0.0;
            $lines = [];

            foreach ($data['items'] as $requested) {
                /** @var SaleItem|null $saleItem */
                $saleItem = $saleItems->get($requested['sale_item_id']);

                if (! $saleItem) {
                    throw ValidationException::withMessages([
                        'items' => 'One of the selected items does not belong to this receipt.',
                    ]);
                }

                $alreadyReturned = (int) $saleItem->returnItems->sum('quantity');
                $returnable = $saleItem->quantity - $alreadyReturned;

                if ($requested['quantity'] > $returnable) {
                    throw ValidationException::withMessages([
                        'items' => "Only {$returnable} unit(s) of \"{$saleItem->name_snapshot}\" can still be returned.",
                    ]);
                }

                $lineTotal = round((float) $saleItem->unit_price * $requested['quantity'], 2);
                $refundAmount += $lineTotal;

                $lines[] = [
                    'sale_item' => $saleItem,
                    'quantity' => $requested['quantity'],
                    'reason' => $requested['reason'],
                    'line_total' => $lineTotal,
                ];
            }

            $refundAmount = round($refundAmount, 2);

            $salesReturn = SalesReturn::create([
                'rma_number' => $this->generateRmaNumber(),
                'sale_id' => $sale->id,
                'user_id' => $userId,
                'refund_method' => $data['refund_method'],
                'refund_amount' => $refundAmount,
                'status' => SalesReturn::STATUS_COMPLETED,
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($lines as $line) {
                /** @var SaleItem $saleItem */
                $saleItem = $line['sale_item'];

                SalesReturnItem::create([
                    'sales_return_id' => $salesReturn->id,
                    'sale_item_id' => $saleItem->id,
                    'part_variant_id' => $saleItem->part_variant_id,
                    'name_snapshot' => $saleItem->name_snapshot,
                    'sku_snapshot' => $saleItem->sku_snapshot,
                    'quantity' => $line['quantity'],
                    'unit_price' => $saleItem->unit_price,
                    'line_total' => $line['line_total'],
                    'reason' => $line['reason'],
                ]);

                $stock = $saleItem->partVariant?->stock;

                if ($stock) {
                    StockAdjustment::apply(
                        stock: $stock,
                        quantityChange: $line['quantity'],
                        reason: StockAdjustment::REASON_RETURN,
                        notes: "Return {$salesReturn->rma_number} against {$sale->or_number}",
                        userId: $userId,
                    );
                }
            }

            Auditor::created($salesReturn);

            return $salesReturn->load('items', 'sale', 'user');
        });
    }

    public function formatReturnForConfirmation(SalesReturn $salesReturn): array {

        return [
            'rma_number' => $salesReturn->rma_number,
            'or_number' => $salesReturn->sale?->or_number,
            'date' => $salesReturn->created_at->toDateString(),
            'processed_by' => $salesReturn->user?->name ?? 'Cashier',
            'refund_method' => $salesReturn->refund_method,
            'refund_amount' => (float) $salesReturn->refund_amount,
            'items' => $salesReturn->items->map(fn (SalesReturnItem $item) => [
                'name'   => $item->name_snapshot,
                'sku'    => $item->sku_snapshot,
                'qty'    => $item->quantity,
                'price'  => (float) $item->unit_price,
                'reason' => $item->reason,
            ])->all(),
        ];
    }

    private function generateRmaNumber(): string {
        $today = now();
        $sequence = SalesReturn::whereDate('created_at', $today->toDateString())->count() + 1;

        return sprintf('RMA-%s-%03d', $today->format('Ymd'), $sequence);
    }
}