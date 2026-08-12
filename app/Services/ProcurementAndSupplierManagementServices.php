<?php

namespace App\Services;

use App\Mail\PurchaseOrderPlaced;
use App\Mail\ReturnToVendorNotice;
use App\Models\Part;
use App\Models\PartVariant;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\ReturnToVendor;
use App\Models\ReturnToVendorItem;
use App\Models\StockAdjustment;
use App\Models\Supplier;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use App\Helper\Auditor;


class ProcurementAndSupplierManagementServices
{
  
    public function supplier_directory_service(): array {

        $suppliers = Supplier::query()
                            ->orderBy('name')
                            ->get()
                            ->map(fn (Supplier $supplier) => $this->map_supplier_summary($supplier))
                            ->values();

        return [
                    'suppliers' => $suppliers,
                    'stats'     => [
                                    'total'             => $suppliers->count(),
                                    'active'            => $suppliers->where('is_active', true)->count(),
                                    'parts_sourced'     => $suppliers->sum('parts_count'),
                                    'needing_attention' => $suppliers->where('low_stock_count', '>', 0)->count(),
                                ],
              ];
    }

    public function supplier_store_service(array $data): Supplier {

        $supplier = Supplier::create($data);

        Auditor::created($supplier);

        return $supplier;
    }

    public function supplier_update_service(Supplier $supplier, array $data): Supplier {

        $supplier->update($data);

        Auditor::updated($supplier);

        return $supplier;
    }

    public function supplier_update_status_service(Supplier $supplier, bool $isActive): void {

        $supplier->update(['is_active' => $isActive]);

        Auditor::updated($supplier);
    }

    public function supplier_remove_service(Supplier $supplier): void {

        Auditor::deleted($supplier);

        $supplier->delete();
    }

    public function purchase_order_creation_service(): array {

        $suppliers = Supplier::query()
                            ->where('is_active', true)
                            ->orderBy('name')
                            ->get(['id', 'name']);

        $variants = PartVariant::query()
                                ->with('part:id,name,supplier_id')
                                ->whereHas('part', fn ($query) => $query->whereNotNull('supplier_id'))
                                ->where('is_active', true)
                                ->orderBy('sku')
                                ->get()
                                ->filter(fn (PartVariant $variant) => $variant->part !== null)
                                ->map(fn (PartVariant $variant) => [
                                    'id' => $variant->id,
                                    'part' => $variant->display_name,
                                    'sku' => $variant->sku,
                                    'supplierId' => $variant->part->supplier_id,
                                    'costPrice' => (float) $variant->cost_price,
                                ])
                                ->values();

        $purchaseOrders = PurchaseOrder::query()
                                        ->with(['items.variant.part'])
                                        ->orderByDesc('created_at')
                                        ->get()
                                        ->map(fn (PurchaseOrder $purchaseOrder) => $this->map_purchase_order_summary($purchaseOrder))
                                        ->values();

        return [
            'suppliers'      => $suppliers,
            'variants'       => $variants,
            'purchaseOrders' => $purchaseOrders,
        ];
    }

   public function purchase_order_store_service(array $data, ?string $userId): PurchaseOrder {
        return DB::transaction(function () use ($data, $userId) {
            $placeOrder = (bool) ($data['place_order'] ?? false);

            $purchaseOrder = PurchaseOrder::create([
                'supplier_id' => $data['supplier_id'],
                'status' => $placeOrder ? PurchaseOrder::STATUS_ORDERED : PurchaseOrder::STATUS_DRAFT,
                'order_date' => $placeOrder ? now()->toDateString() : null,
                'expected_date' => $data['expected_date'] ?? null,
                'notes' => $data['notes'] ?? null,
                'created_by' => $userId,
            ]);

            $purchaseOrder->items()->createMany(
                collect($data['items'])->map(fn (array $item) => [
                    'part_variant_id' => $item['variant_id'],
                    'quantity_ordered' => $item['quantity_ordered'],
                    'quantity_received' => 0,
                    'unit_cost' => $item['unit_cost'],
                ])->all()
            );

            Auditor::created($purchaseOrder);

            return $purchaseOrder->load(['items.variant.part', 'supplier']);
        });
    }


    public function goods_receipt_index_service(): array {

        $purchaseOrders = PurchaseOrder::query()
                                        ->whereIn('status', [PurchaseOrder::STATUS_ORDERED, PurchaseOrder::STATUS_PARTIALLY_RECEIVED])
                                        ->with([
                                            'supplier:id,name',
                                            'items.variant:id,part_id,sku,attribute_label',
                                            'items.variant.part:id,name',
                                        ])
                                        ->whereHas('items', fn ($query) => $query->whereColumn('quantity_received', '<', 'quantity_ordered'))
                                        ->orderByDesc('order_date')
                                        ->get()
                                        ->map(fn (PurchaseOrder $purchaseOrder) => $this->map_goods_receipt_order_summary($purchaseOrder))
                                        ->values();

        return [
            'orders' => $purchaseOrders,
        ];
    }

    public function goods_receipt_store_service(PurchaseOrder $purchaseOrder, array $data, ?string $userId): PurchaseOrder {

        return DB::transaction(function () use ($purchaseOrder, $data, $userId) {
            $items = $purchaseOrder->items()->get()->keyBy('id');

            foreach ($data['items'] as $row) {
                $qtyNow = (int) $row['quantity_received_now'];

                if ($qtyNow <= 0) {
                    continue;
                }

                /** @var PurchaseOrderItem $item */
                $item = $items->get($row['purchase_order_item_id']);

                if (! $item) {
                    continue;
                }

                $item->increment('quantity_received', $qtyNow);

                $stock = $item->variant?->stock;

                if ($stock) {
                    StockAdjustment::apply(
                        $stock,
                        $qtyNow,
                        StockAdjustment::REASON_PURCHASE_RECEIPT,
                        $data['notes'] ?? null,
                        $userId
                    );
                }
            }

            $purchaseOrder->refresh()->load('items');

            $oldStatus = $purchaseOrder->status;
            $newStatus = $purchaseOrder->is_fully_received
                ? PurchaseOrder::STATUS_RECEIVED
                : PurchaseOrder::STATUS_PARTIALLY_RECEIVED;

            $purchaseOrder->update(['status' => $newStatus]);

            Auditor::statusChanged($purchaseOrder, $oldStatus, $newStatus);

            return $purchaseOrder->fresh(['items.variant.part', 'supplier']);
        });
    }

    public function purchase_order_send_email_service(PurchaseOrder $purchaseOrder): void {

        $purchaseOrder->loadMissing(['supplier', 'items.variant.part']);

        if ($purchaseOrder->status === PurchaseOrder::STATUS_DRAFT) {
            throw ValidationException::withMessages([
                'status' => 'Place the order before emailing it to the supplier — drafts are not finalized.',
            ]);
        }

        if (empty($purchaseOrder->supplier?->email)) {
            throw ValidationException::withMessages([
                'email' => 'This supplier has no email address on file.',
            ]);
        }

        Mail::to($purchaseOrder->supplier->email)->queue(new PurchaseOrderPlaced($purchaseOrder));
    }

    public function purchase_order_cancel_service(PurchaseOrder $purchaseOrder): PurchaseOrder {
        if (! in_array($purchaseOrder->status, [PurchaseOrder::STATUS_DRAFT, PurchaseOrder::STATUS_ORDERED], true)) {
            throw ValidationException::withMessages([
                'status' => 'Only draft or ordered purchase orders can be cancelled...',
            ]);
        }

        $oldStatus = $purchaseOrder->status;
        $purchaseOrder->update(['status' => PurchaseOrder::STATUS_CANCELLED]);
        
        Auditor::statusChanged($purchaseOrder, $oldStatus, PurchaseOrder::STATUS_CANCELLED);

        return $purchaseOrder->fresh(['items.variant.part', 'supplier']);
    }

    public function return_vendor_index_service(): array {

        $returns = ReturnToVendor::query()
                                  ->with([
                                      'supplier:id,name',
                                      'items.variant:id,part_id,sku,attribute_label',
                                      'items.variant.part:id,name',
                                  ])
                                  ->orderByDesc('created_at')
                                  ->get()
                                  ->map(fn (ReturnToVendor $returnToVendor) => $this->map_return_to_vendor_summary($returnToVendor))
                                  ->values();

        return [
            'returns'          => $returns,
            'receivable_stock' => $this->map_receivable_stock(),
        ];
    }

    public function return_vendor_store_service(array $data, ?string $userId): Collection {

        return DB::transaction(function () use ($data, $userId) {
            $items = collect($data['items']);

            $variants = PartVariant::query()
                                    ->with(['part:id,supplier_id', 'stock'])
                                    ->whereIn('id', $items->pluck('part_variant_id'))
                                    ->get()
                                    ->keyBy('id');

            $groupedBySupplier = $items->groupBy(
                fn (array $item) => $variants->get($item['part_variant_id'])?->part?->supplier_id
            );

            $created = collect();

            foreach ($groupedBySupplier as $supplierId => $supplierItems) {

                if (! $supplierId) {
                    continue; 
                }

                $returnToVendor = ReturnToVendor::create([
                    'supplier_id' => $supplierId,
                    'status'      => ReturnToVendor::STATUS_PENDING_APPROVAL,
                    'notes'       => $data['notes'] ?? null,
                    'created_by'  => $userId,
                ]);

                foreach ($supplierItems as $item) {
                    /** @var PartVariant|null $variant */
                    $variant = $variants->get($item['part_variant_id']);

                    $returnToVendor->items()->create([
                        'part_variant_id'   => $item['part_variant_id'],
                        'quantity_returned' => $item['quantity'],
                        'unit_cost'         => $variant?->cost_price ?? 0,
                        'reason'            => $item['reason'],
                    ]);

                    if ($variant?->stock) {
                        StockAdjustment::apply(
                            $variant->stock,
                            -$item['quantity'],
                            StockAdjustment::REASON_RETURN,
                            $data['notes'] ?? null,
                            $userId
                        );
                    }
                }

                Auditor::created($returnToVendor);

                $created->push($returnToVendor->load(['items.variant.part', 'supplier']));
            }

            return $created;
        });
    }

    public function return_vendor_approve_service(ReturnToVendor $returnToVendor): ReturnToVendor {
        if ($returnToVendor->status !== ReturnToVendor::STATUS_PENDING_APPROVAL) {
            throw ValidationException::withMessages([
                'status' => 'Only returns awaiting approval can be approved.',
            ]);
        }

        $oldStatus = $returnToVendor->status;
        $returnToVendor->update(['status' => ReturnToVendor::STATUS_SHIPPED]);

        Auditor::statusChanged($returnToVendor, $oldStatus, ReturnToVendor::STATUS_SHIPPED);

        return $returnToVendor->fresh(['items.variant.part', 'supplier']);
    }

    public function return_vendor_reject_service(ReturnToVendor $returnToVendor, ?string $reason, ?string $userId): ReturnToVendor {

        if ($returnToVendor->status !== ReturnToVendor::STATUS_PENDING_APPROVAL) {
            throw ValidationException::withMessages([
                'status' => 'Only returns awaiting approval can be rejected.',
            ]);
        }

        return DB::transaction(function () use ($returnToVendor, $reason, $userId) {
            $returnToVendor->loadMissing('items.variant.stock');

            foreach ($returnToVendor->items as $item) {
                $stock = $item->variant?->stock;

                if ($stock) {
                    StockAdjustment::apply(
                        $stock,
                        $item->quantity_returned, 
                        StockAdjustment::REASON_RETURN,
                        $reason ?? 'Return rejected — stock restored.',
                        $userId
                    );
                }
            }

            $oldStatus = $returnToVendor->status;

            $returnToVendor->update([
                'status' => ReturnToVendor::STATUS_REJECTED,
                'notes'  => $reason
                    ? trim(($returnToVendor->notes ? $returnToVendor->notes."\n\n" : '')."Rejected: {$reason}")
                    : $returnToVendor->notes,
            ]);

            Auditor::statusChanged($returnToVendor, $oldStatus, ReturnToVendor::STATUS_REJECTED);

            return $returnToVendor->fresh(['items.variant.part', 'supplier']);
        });
    }

    public function return_vendor_complete_service(ReturnToVendor $returnToVendor): ReturnToVendor {

        if ($returnToVendor->status !== ReturnToVendor::STATUS_SHIPPED) {
            throw ValidationException::withMessages([
                'status' => 'Only shipped returns can be marked completed.',
            ]);
        }

        $oldStatus = $returnToVendor->status;
        $returnToVendor->update(['status' => ReturnToVendor::STATUS_COMPLETED]);

        Auditor::statusChanged($returnToVendor, $oldStatus, ReturnToVendor::STATUS_COMPLETED);

        return $returnToVendor->fresh(['items.variant.part', 'supplier']);
    }

    public function return_vendor_send_email_service(ReturnToVendor $returnToVendor): void {

        $returnToVendor->loadMissing(['supplier', 'items.variant.part']);

        if ($returnToVendor->status === ReturnToVendor::STATUS_PENDING_APPROVAL) {
            throw ValidationException::withMessages([
                'status' => 'Approve the return before emailing the vendor — it isn\'t confirmed yet.',
            ]);
        }

        if (empty($returnToVendor->supplier?->email)) {
            throw ValidationException::withMessages([
                'email' => 'This supplier has no email address on file.',
            ]);
        }

        Mail::to($returnToVendor->supplier->email)->queue(new ReturnToVendorNotice($returnToVendor));
    }

    protected function map_return_to_vendor_summary(ReturnToVendor $returnToVendor): array {

        return [
                'id'          => $returnToVendor->id,
                'rtv_number'  => $returnToVendor->rtv_number,
                'supplier_name' => $returnToVendor->supplier?->name,
                'status'      => $returnToVendor->status,
                'created_at'  => optional($returnToVendor->created_at)->toDateString(),
                'items'       => $returnToVendor->items->map(fn (ReturnToVendorItem $item) => [
                                    'id'           => $item->id,
                                    'part_name'    => $item->variant?->display_name,
                                    'sku'          => $item->variant?->sku,
                                    'qty_returned' => $item->quantity_returned,
                                    'unit_cost'    => (float) $item->unit_cost,
                                    'reason'       => $item->reason,
                ])->values(),
                'notes'       => $returnToVendor->notes,
        ];
    }


    protected function map_receivable_stock(): Collection {

        return PartVariant::query()
                           ->with(['part:id,name,supplier_id', 'part.supplier:id,name', 'stock'])
                           ->where('is_active', true)
                           ->whereHas('stock', fn ($query) => $query->where('quantity', '>', 0))
                           ->whereHas('part', fn ($query) => $query->whereNotNull('supplier_id'))
                           ->orderBy('sku')
                           ->get()
                           ->filter(fn (PartVariant $variant) => $variant->part !== null)
                           ->map(fn (PartVariant $variant) => [
                                'id'            => $variant->id,
                                'part_name'     => $variant->display_name,
                                'sku'           => $variant->sku,
                                'supplier_name' => $variant->part->supplier?->name,
                                'available'     => $variant->stock?->quantity ?? 0,
                                'unit_cost'     => (float) $variant->cost_price,
                           ])
                           ->values();
    }

    protected function map_supplier_summary(Supplier $supplier): array {

        $parts = Part::query()
                     ->where('supplier_id', $supplier->id)
                     ->with(['variants' => fn ($query) => $query->with('stock')])
                     ->get();

        $partsRows = $this->build_parts_rows($parts);

        $lowStockCount = $partsRows->whereIn('status', ['low', 'out'])->count();

        $purchaseAdjustments = StockAdjustment::query()
                                              ->where('reason', StockAdjustment::REASON_PURCHASE_RECEIPT)
                                              ->whereHas('stock.variant.part', fn ($query) => $query->where('supplier_id', $supplier->id))
                                              ->with('stock.variant')
                                              ->get();

        $totalSpend = $purchaseAdjustments->sum(
            fn (StockAdjustment $adjustment) => $adjustment->quantity_change
                * (float) ($adjustment->stock?->variant?->cost_price ?? 0)
        );

        $lastRestockAt = $purchaseAdjustments->max('created_at');

        return [
                    'id'              => $supplier->id,
                    'name'            => $supplier->name,
                    'contact_person'  => $supplier->contact_person,
                    'phone'           => $supplier->phone,
                    'email'           => $supplier->email,
                    'address'         => $supplier->address,
                    'is_active'       => $supplier->is_active,
                    'parts_count'     => $parts->count(),
                    'low_stock_count' => $lowStockCount,
                    'total_spend'     => round($totalSpend, 2),
                    'last_restock_at' => optional($lastRestockAt)->toDateString(),
                    'parts'           => $partsRows->values(),
              ];
    }

    /**
     * @param  Collection<int, Part>  $parts
     */
    protected function build_parts_rows(Collection $parts): Collection {

        return $parts->flatMap(function (Part $part) {
            return $part->variants->map(function (PartVariant $variant) {
                $qty = $variant->stock?->quantity ?? 0;
                $reorderPoint = $variant->stock?->reorder_point ?? 0;

                $status = match (true) {
                    $qty <= 0 => 'out',
                    $qty <= $reorderPoint => 'low',
                    default => 'ok',
                };

                return [
                    'sku' => $variant->sku,
                    'name' => $variant->display_name,
                    'qty' => $qty,
                    'status' => $status,
                ];
            });
        });
    }

    protected function map_goods_receipt_order_summary(PurchaseOrder $purchaseOrder): array {

        return [
                'id'             => $purchaseOrder->id,
                'po_number'      => $purchaseOrder->po_number,
                'supplier_name'  => $purchaseOrder->supplier?->name,
                'order_date'     => optional($purchaseOrder->order_date)->toDateString(),
                'expected_date'  => optional($purchaseOrder->expected_date)->toDateString(),
                'items'          => $purchaseOrder->items->map(fn (PurchaseOrderItem $item) => [
                                        'id'                => $item->id,
                                        'part_name'         => $item->variant?->display_name,
                                        'sku'               => $item->variant?->sku,
                                        'quantity_ordered'  => $item->quantity_ordered,
                                        'quantity_received' => $item->quantity_received,
                                        'unit_cost'         => (float) $item->unit_cost,
                ])->values(),
        ];
    }

    protected function map_purchase_order_summary(PurchaseOrder $purchaseOrder): array {

        return [
                'id'           => $purchaseOrder->id,
                'poNumber'     => $purchaseOrder->po_number,
                'supplierId'   => $purchaseOrder->supplier_id,
                'status'       => $purchaseOrder->status,
                'orderDate'    => optional($purchaseOrder->order_date)->toDateString(),
                'expectedDate' => optional($purchaseOrder->expected_date)->toDateString(),
                'notes'        => $purchaseOrder->notes,
                'items'        => $purchaseOrder->items->map(fn (PurchaseOrderItem $item) => [
                                        'id'               => $item->id,
                                        'variantId'        => $item->part_variant_id,
                                        'quantityOrdered'  => $item->quantity_ordered,
                                        'quantityReceived' => $item->quantity_received,
                                        'unitCost'         => (float) $item->unit_cost,
                ])->values(),
        ];
    }


}