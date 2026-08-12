<?php

namespace App\Services;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Compatibility;
use App\Models\Part;
use App\Models\PartVariant;
use App\Models\Stock;
use App\Models\StockAdjustment;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use App\Helper\Auditor;

class InventoryManagementServices
{
   
    private const TAX_RATE = 0.12;
    private const ADJUSTMENTS_PER_PAGE = 20;

    public function parts_master_file(): array {

        $parts = Part::query()
                    ->with([
                        'brand:id,name',
                        'category:id,name',
                        'supplier:id,name',
                        'variants' => fn ($query) => $query->orderBy('attribute_label'),
                        'variants.stock',
                        'compatibilities',
                    ])
                    ->orderBy('name')
                    ->get()
                    ->map(fn (Part $part) => $this->transform_part($part))
                    ->values();

        return [
            'parts'      => $parts,
            'categories' => Category::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'brands'     => Brand::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'suppliers'  => Supplier::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
        ];
    }

    public function store_part(array $data): Part {

        return DB::transaction(function () use ($data) {
            $part = Part::create([
                                    'brand_id' => $data['brand_id'] ?? null,
                                    'category_id' => $data['category_id'],
                                    'supplier_id' => $data['supplier_id'] ?? null,
                                    'name' => $data['name'],
                                    'base_sku' => $data['base_sku'],
                                    'unit_of_measure' => $data['unit_of_measure'] ?? 'piece',
                                    'description' => $data['description'] ?? null,
                                    'is_active' => $data['is_active'] ?? true,
                                ]);

            foreach ($data['variants'] as $variantData) {
                /** @var PartVariant $variant */
                $variant = $part->variants()->create([

                    'attribute_label' => $variantData['attribute_label'] ?? null,
                    'sku'             => $variantData['sku'],
                    'barcode'         => $variantData['barcode'] ?? null,
                    'cost_price'      => $variantData['cost_price'] ?? 0,
                    'selling_price'   => $this->priceInclusiveOfVat((float) ($variantData['selling_price'] ?? 0)),
                    'is_active'       => $variantData['is_active'] ?? true,

                ]);

                $variant->stock()->create([

                    'quantity'      => $variantData['quantity'] ?? 0,
                    'reorder_point' => $variantData['reorder_point'] ?? 0,

                ]);
            }

            foreach ($data['compatibilities'] ?? [] as $compatibility) {

                $part->compatibilities()->create([
                    'vehicle_make'  => $compatibility['vehicle_make'],
                    'vehicle_model' => $compatibility['vehicle_model'],
                    'year_range'    => $compatibility['year_range'] ?? null,
                ]);
            }

            Auditor::created($part);

            return $part->load(['brand', 'category', 'supplier', 'variants.stock', 'compatibilities']);
        });
    }

    public function update_part(Part $part, array $data): array {

        return DB::transaction(function () use ($part, $data) {

            $part->update([
                            'brand_id'        => $data['brand_id'] ?? null,
                            'category_id'     => $data['category_id'],
                            'supplier_id'     => $data['supplier_id'] ?? null,
                            'name'            => $data['name'],
                            'base_sku'        => $data['base_sku'],
                            'unit_of_measure' => $data['unit_of_measure'] ?? $part->unit_of_measure,
                            'description'     => $data['description'] ?? null,
                            'is_active'       => $data['is_active'] ?? $part->is_active,
                        ]);

            Auditor::updated($part);

            foreach ($data['variants'] as $variantData) {
                $variant = !empty($variantData['id'])
                    ? $part->variants()->whereKey($variantData['id'])->first()
                    : null;

                $attributes = [
                    'attribute_label' => $variantData['attribute_label'] ?? null,
                    'sku'             => $variantData['sku'],
                    'barcode'         => $variantData['barcode'] ?? null,
                    'cost_price'      => $variantData['cost_price'] ?? 0,
                    'selling_price'   => $this->priceInclusiveOfVat((float) ($variantData['selling_price'] ?? 0)),
                    'is_active'       => $variantData['is_active'] ?? true,
                ];

                if ($variant) {
                    $variant->update($attributes);
                } else {
                    $variant = $part->variants()->create($attributes);
                }

                if ($variant->stock) {
                    $variant->stock->update([
                        'reorder_point' => $variantData['reorder_point'] ?? $variant->stock->reorder_point,
                    ]);
                } else {
                    $variant->stock()->create([

                        'quantity'      => $variantData['quantity'] ?? 0,
                        'reorder_point' => $variantData['reorder_point'] ?? 0,

                    ]);
                }
            }

            $keptIds = collect($data['variants'])->pluck('id')->filter()->all();
            $part->variants()->whereNotIn('id', $keptIds)->get()
                ->each(fn (PartVariant $variant) => $variant->delete());

            $part->compatibilities()->delete();
            foreach ($data['compatibilities'] ?? [] as $compatibility) {
                $part->compatibilities()->create([

                    'vehicle_make'  => $compatibility['vehicle_make'],
                    'vehicle_model' => $compatibility['vehicle_model'],
                    'year_range'    => $compatibility['year_range'] ?? null,

                ]);
            }

            return $this->transform_part(
                $part->fresh(['brand', 'category', 'supplier', 'variants.stock', 'compatibilities'])
            );
        });
    }


    public function destroy_part(Part $part): void {
        Auditor::deleted($part);

        $part->delete();
    }

    public function update_part_status(Part $part, bool $isActive): array {

        $part->update(['is_active' => $isActive]);

        Auditor::updated($part);

        return $this->transform_part(
            $part->fresh(['brand', 'category', 'supplier', 'variants.stock', 'compatibilities'])
        );
    }

    public function adjust_stock(
        PartVariant $variant,
        int $quantityChange,
        string $reason,
        ?string $notes = null,
        ?string $userId = null
    ): Stock {
        $stock = $variant->stock ?? $variant->stock()->create(['quantity' => 0, 'reorder_point' => 0]);

        if ($quantityChange < 0 && ($stock->quantity + $quantityChange) < 0) {
            throw new InvalidArgumentException('Adjustment would drop stock below zero.');
        }

        StockAdjustment::apply($stock, $quantityChange, $reason, $notes, $userId);

        return $stock->fresh();
    }

    public function stock_adjustments_index_service(array $filters = []): array {

        $query = StockAdjustment::query()->with(['stock.variant.part', 'user:id,first_name,last_name']);

        if (! empty($filters['q'])) {
            $search = $filters['q'];

            $query->whereHas('stock.variant', function ($q) use ($search) {
                $q->where('sku', 'like', "%{$search}%")
                  ->orWhere('barcode', $search)
                  ->orWhereHas('part', fn ($p) => $p->where('name', 'like', "%{$search}%"));
            });
        }

        if (! empty($filters['reasons'])) {
            $query->whereIn('reason', $filters['reasons']);
        }

        if (! empty($filters['user_id'])) {
            $filters['user_id'] === 'system'
                ? $query->whereNull('user_id')
                : $query->where('user_id', $filters['user_id']);
        }

        match ($filters['date_range'] ?? '30d') {
            'today' => $query->whereDate('created_at', now()->toDateString()),
            '7d'    => $query->where('created_at', '>=', now()->subDays(7)),
            '30d'   => $query->where('created_at', '>=', now()->subDays(30)),
            default => null,
        };

        $query->latest('created_at')->orderByDesc('id');

        $ledger = $query
            ->paginate(self::ADJUSTMENTS_PER_PAGE)
            ->withQueryString()
            ->through(fn (StockAdjustment $adjustment) => $this->transform_stock_adjustment($adjustment));

        return [
            'ledger'   => $ledger,
            'variants' => $this->stock_adjustment_variant_options(),
            'causers'  => $this->stock_adjustment_causer_options(),
            'stats'    => $this->stock_adjustment_stats(),
        ];
    }

    public function stock_adjustment_variant_history_service(PartVariant $variant): array {

        $stock = $variant->stock;

        $history = $stock
            ? StockAdjustment::query()
                ->where('stock_id', $stock->id)
                ->with('user:id,first_name,last_name')
                ->latest('created_at')
                ->orderByDesc('id')
                ->get()
                ->map(fn (StockAdjustment $adjustment) => $this->transform_stock_adjustment($adjustment))
                ->values()
            : collect();

        return [
            'variant' => [
                'id'      => $variant->id,
                'part'    => $variant->display_name,
                'sku'     => $variant->sku,
                'qty'     => $stock?->quantity ?? 0,
                'reorder' => $stock?->reorder_point ?? 0,
            ],
            'history' => $history,
        ];
    }

    public function store_manual_stock_adjustment_service(array $data, ?string $userId): Stock {

        if (! in_array($data['reason'], StockAdjustment::MANUAL_REASONS, true)) {
            throw new InvalidArgumentException('That reason cannot be recorded from this form.');
        }

        if ($data['reason'] === StockAdjustment::REASON_DAMAGE && trim($data['notes'] ?? '') === '') {
            throw new InvalidArgumentException('Notes are required for damage write-offs.');
        }

        $variant = PartVariant::findOrFail($data['variant_id']);

        $quantityChange = $this->resolve_manual_adjustment_delta($variant, $data);

        return $this->adjust_stock($variant, $quantityChange, $data['reason'], $data['notes'] ?? null, $userId);
    }

    private function resolve_manual_adjustment_delta(PartVariant $variant, array $data): int {

        $quantity = (int) $data['quantity'];

        if ($data['reason'] === StockAdjustment::REASON_MANUAL_COUNT && ($data['mode'] ?? 'delta') === 'count') {
            $currentQty = $variant->stock?->quantity ?? 0;

            return $quantity - $currentQty;
        }

        return $data['reason'] === StockAdjustment::REASON_DAMAGE ? -abs($quantity) : $quantity;
    }

    private function transform_stock_adjustment(StockAdjustment $adjustment): array {

        $variant = $adjustment->stock?->variant;

        return [
                    'id'         => $adjustment->id,
                    'reason'     => $adjustment->reason,
                    'change'     => $adjustment->quantity_change,
                    'after'      => $adjustment->quantity_after,
                    'variant_id' => $variant?->id,
                    'part_name'  => $variant?->display_name,
                    'sku'        => $variant?->sku,
                    'user_id'    => $adjustment->user_id,
                    'user_name'  => $adjustment->user?->fullName,
                    'notes'      => $adjustment->notes,
                    'created_at' => optional($adjustment->created_at)->toIso8601String(),
               ];
    }


    private function stock_adjustment_variant_options(): array {

        return PartVariant::query()
                           ->where('is_active', true)
                           ->with(['part:id,name', 'stock'])
                           ->orderBy('sku')
                           ->get()
                           ->map(fn (PartVariant $variant) => [
                                'id'      => $variant->id,
                                'part'    => $variant->display_name,
                                'sku'     => $variant->sku,
                                'barcode' => $variant->barcode,
                                'qty'     => $variant->stock?->quantity ?? 0,
                                'reorder' => $variant->stock?->reorder_point ?? 0,
                           ])
                           ->values()
                           ->all();
    }

    private function stock_adjustment_causer_options(): array {

        $userIds = StockAdjustment::query()->whereNotNull('user_id')->distinct()->pluck('user_id');

        return User::query()
                   ->whereIn('id', $userIds)
                   ->orderBy('first_name')
                   ->get(['id', 'first_name', 'last_name'])
                   ->map(fn (User $user) => ['id' => $user->id, 'name' => $user->fullName])
                   ->values()
                   ->all();
    }

    private function stock_adjustment_stats(): array {

        $today = now()->toDateString();

        $todaysEntries = StockAdjustment::query()->whereDate('created_at', $today)->get(['user_id']);
        $manualToday   = $todaysEntries->whereNotNull('user_id')->count();

        $last30 = StockAdjustment::query()->where('created_at', '>=', now()->subDays(30));

        $damageLast30 = (clone $last30)->where('reason', StockAdjustment::REASON_DAMAGE);

        return [
                    'adjustments_today'   => $todaysEntries->count(),
                    'manual_today'        => $manualToday,
                    'system_today'        => $todaysEntries->count() - $manualToday,
                    'net_change_30d'      => (int) (clone $last30)->sum('quantity_change'),
                    'damage_total_30d'    => (int) (clone $damageLast30)->sum('quantity_change'),
                    'damage_entries_30d'  => (clone $damageLast30)->count(),
                    'below_reorder_count' => Stock::query()->whereColumn('quantity', '<=', 'reorder_point')->count(),
               ];
    }

    public function compatibility_matrix_page(array $filters): array {

        $categories = Category::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']);

        $brands = Brand::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']);

        $selectedCategoryId = $filters['category_id'] ?? $categories->first()?->id;

        $selectedBrandId = $filters['brand_id'] ?? null;

        return [
            'categories'         => $categories,
            'brands'             => $brands,
            'selectedCategoryId' => $selectedCategoryId,
            'selectedBrandId'    => $selectedBrandId,
            'vehicles'           => $this->vehicle_options(),
            'grid'               => $selectedCategoryId
                                        ? $this->compatibility_grid($selectedCategoryId, $selectedBrandId)
                                        : ['parts' => [], 'vehicles' => [], 'gapVehicles' => []],
            'lookup'             => [
                                        'make'    => $filters['vehicle_make'] ?? null,
                                        'model'   => $filters['vehicle_model'] ?? null,
                                        'results' => (!empty($filters['vehicle_make']) && !empty($filters['vehicle_model']))
                                            ? $this->vehicle_lookup($filters['vehicle_make'], $filters['vehicle_model'])
                                            : [],
                                    ],
        ];
    }

    public function vehicle_options(): array {

        $rows = Compatibility::query()
                            ->select('vehicle_make', 'vehicle_model')
                            ->distinct()
                            ->orderBy('vehicle_make')
                            ->orderBy('vehicle_model')
                            ->get();

        return [

            'makes'        => $rows->pluck('vehicle_make')->unique()->values(),
            'modelsByMake' => $rows->groupBy('vehicle_make')
                ->map(fn ($group) => $group->pluck('vehicle_model')->unique()->values()),
        ];
    }

    public function compatibility_grid(string $categoryId, ?string $brandId = null): array {

        $parts = Part::query()
                    ->where('category_id', $categoryId)
                    ->where('is_active', true)
                    ->when($brandId, fn ($query) => $query->where('brand_id', $brandId))
                    ->with(['variants.stock', 'compatibilities'])
                    ->orderBy('name')
                    ->get();

        $allVehicles = Compatibility::query()
                                    ->select('vehicle_make', 'vehicle_model')
                                    ->distinct()
                                    ->orderBy('vehicle_make')
                                    ->orderBy('vehicle_model')
                                    ->get();

        $coveredKeys = $parts->flatMap(
            fn (Part $part) => $part->compatibilities->map(
                fn (Compatibility $c) => "{$c->vehicle_make}|{$c->vehicle_model}"
            )
        )->unique();

        $gridParts = $parts->map(function (Part $part) {
            $fitments = $part->compatibilities->mapWithKeys(
                fn (Compatibility $c) => ["{$c->vehicle_make}|{$c->vehicle_model}" => [
                    'year_range' => $c->year_range,
                ]]
            );

            return [
                        'id'          => $part->id,
                        'name'        => $part->name,
                        'sku'         => $part->base_sku,
                        'stock_state' => $this->aggregate_stock_state($part),
                        'fitments'    => $fitments,
                    ];
        })->values();

        $gapVehicles = $allVehicles->reject(
            fn ($v) => $coveredKeys->contains("{$v->vehicle_make}|{$v->vehicle_model}")
        )->values();

        return [
                    'parts'       => $gridParts,
                    'vehicles'    => $allVehicles,
                    'gapVehicles' => $gapVehicles,
              ];
    }

    public function vehicle_lookup(string $make, string $model): array {

        $compatibilities = Compatibility::query()
                                        ->where('vehicle_make', $make)
                                        ->where('vehicle_model', $model)
                                        ->with(['part' => fn ($q) => $q->where('is_active', true)->with(['category:id,name', 'variants.stock'])])
                                        ->get()
                                        ->filter(fn (Compatibility $c) => $c->part !== null);

        return $compatibilities
            ->groupBy('part_id')
            ->map(function ($rows) {
                /** @var Part $part */
                $part = $rows->first()->part;
                $prices = $part->variants->pluck('selling_price')->map(fn ($p) => (float) $p);

                return [

                            'part_id'     => $part->id,
                            'name'        => $part->name,
                            'sku'         => $part->base_sku,
                            'category'    => $part->category?->name,
                            'price_min'   => $prices->min() ?? 0,
                            'price_max'   => $prices->max() ?? 0,
                            'stock_state' => $this->aggregate_stock_state($part),
                            'total_stock' => $part->variants->sum(fn (PartVariant $v) => $v->stock?->quantity ?? 0),
                            'year_ranges' => $rows->pluck('year_range')->filter()->unique()->values(),

                        ];
            })
            ->values()
            ->all();
    }

    private function transform_part(Part $part): array {

        $variants = $part->variants->map(function (PartVariant $variant) {
            $priceInclVat = (float) $variant->selling_price;
            $priceExclVat = $this->priceExclusiveOfVat($priceInclVat);

            return [

                    'id'             => $variant->id,
                    'label'          => $variant->attribute_label,
                    'sku'            => $variant->sku,
                    'barcode'        => $variant->barcode,
                    'cost_price'     => (float) $variant->cost_price,
                    'price'          => $priceExclVat,
                    'price_with_vat' => $priceInclVat,
                    'vat_amount'     => round($priceInclVat - $priceExclVat, 2),
                    'stock'          => $variant->stock?->quantity ?? 0,
                    'reorder_point'  => $variant->stock?->reorder_point ?? 0,
                    'is_low'         => (bool) ($variant->stock?->is_low ?? false),
                    'is_out'         => (bool) ($variant->stock?->is_out ?? true),
                    'is_active'      => $variant->is_active,
                ];
        })->values();

        $compatibilities = $part->compatibilities->map(fn (Compatibility $compatibility) => [

            'id'            => $compatibility->id,
            'vehicle_make'  => $compatibility->vehicle_make,
            'vehicle_model' => $compatibility->vehicle_model,
            'year_range'    => $compatibility->year_range,

        ])->values();

        return [
                    'id'              => $part->id,
                    'name'            => $part->name,
                    'baseSku'         => $part->base_sku,
                    'unit'            => $part->unit_of_measure,
                    'description'     => $part->description,
                    'is_active'       => $part->is_active,
                    'category'        => $part->category?->name,
                    'category_id'     => $part->category_id,
                    'brand'           => $part->brand?->name,
                    'brand_id'        => $part->brand_id,
                    'supplier'        => $part->supplier?->name,
                    'supplier_id'     => $part->supplier_id,
                    'variants'        => $variants,
                    'compatibilities' => $compatibilities,
                ];
    }


    /**
     * VAT-exclusive → VAT-inclusive, for persisting a selling price.
     */
    private function priceInclusiveOfVat(float $exclusivePrice): float {
        return round($exclusivePrice * (1 + self::TAX_RATE), 2);
    }

    /**
     * VAT-inclusive → VAT-exclusive, for re-populating edit forms with the
     * same base price an encoder originally typed (see transform_part()).
     */
    private function priceExclusiveOfVat(float $inclusivePrice): float {
        return round($inclusivePrice / (1 + self::TAX_RATE), 2);
    }


    private function aggregate_stock_state(Part $part): string {

        $variants = $part->variants;
        if ($variants->isEmpty()) {
            return 'out';
        }

        $totalQuantity = $variants->sum(fn (PartVariant $v) => $v->stock?->quantity ?? 0);
        if ($totalQuantity <= 0) {
            return 'out';
        }

        $anyLow = $variants->contains(fn (PartVariant $v) => $v->stock?->is_low ?? false);

        return $anyLow ? 'low' : 'in';
    }


    public function catalog_setup_page(int $categoryPage = 1, int $brandPage = 1): array {

        $topLevelPaginator = Category::query()
                                    ->whereNull('parent_id')
                                    ->withCount('parts')
                                    ->orderBy('sort_order')
                                    ->orderBy('name')
                                    ->paginate(10, ['*'], 'category_page', max($categoryPage, 1));

        $topLevelIds = $topLevelPaginator->pluck('id')->all();

        $descendants = empty($topLevelIds)
            ? collect()
            : Category::query()
                      ->whereNotNull('parent_id')
                      ->withCount('parts')
                      ->orderBy('sort_order')
                      ->orderBy('name')
                      ->get();

        $categoryTree = $topLevelPaginator->getCollection()
                        ->map(fn (Category $category) => $this->hydrate_category_node($category, $descendants))
                        ->values()
                        ->all();

        $brandPaginator = Brand::query()
                                ->withCount('parts')
                                ->orderBy('name')
                                ->paginate(10, ['*'], 'brand_page', max($brandPage, 1));

        return [

                'categories'           => $categoryTree,
                'categoriesPagination' => $this->pagination_meta($topLevelPaginator),
                'brands'               => $brandPaginator->getCollection()
                                            ->map(fn (Brand $brand) => $this->transform_brand($brand))
                                            ->values(),
                'brandsPagination'     => $this->pagination_meta($brandPaginator),
                ];
    }

    public function store_category(array $data): Category {

        $category = Category::create([
                                    'parent_id'  => $data['parent_id'] ?? null,
                                    'name'       => $data['name'],
                                    'sort_order' => $data['sort_order'] ?? 0,
                                    'is_active'  => $data['is_active'] ?? true,
                                ]);

        Auditor::created($category);

        return $category;
    }

    public function update_category(Category $category, array $data): Category {

        if (!empty($data['parent_id']) && $this->is_category_descendant($category, $data['parent_id'])) {
            throw new InvalidArgumentException('Cannot move a category under one of its own descendants.');
        }

        $category->update([
                            'parent_id'  => $data['parent_id'] ?? null,
                            'name'       => $data['name'],
                            'sort_order' => $data['sort_order'] ?? $category->sort_order,
                            'is_active'  => $data['is_active'] ?? $category->is_active,
                        ]);

        Auditor::updated($category);

        return $category->fresh();
    }

    public function destroy_category(Category $category): void {

        if ($category->parts()->exists()) {
            throw new InvalidArgumentException('This category has parts assigned to it and cannot be deleted.');
        }

        Auditor::deleted($category);

        $category->delete();
    }

    public function update_category_status(Category $category, bool $isActive): Category {

        $category->update(['is_active' => $isActive]);

        Auditor::updated($category);

        return $category->fresh();
    }

    public function store_brand(array $data): Brand {
        $brand = Brand::create([
            'name'      => $data['name'],
            'logo_path' => isset($data['logo']) ? $this->store_brand_logo($data['logo']) : null,
            'is_active' => $data['is_active'] ?? true,
        ]);

        Auditor::created($brand);

        return $brand;
    }

    public function update_brand(Brand $brand, array $data): Brand {
        $attributes = [
            'name' => $data['name'],
            'is_active' => $data['is_active'] ?? $brand->is_active,
        ];

        if (isset($data['logo'])) {
            $this->delete_brand_logo($brand);
            $attributes['logo_path'] = $this->store_brand_logo($data['logo']);
        }

        $brand->update($attributes);
        
        Auditor::updated($brand);

        return $brand->fresh();
    }

    public function destroy_brand(Brand $brand): void {
        $this->delete_brand_logo($brand);
        
        Auditor::deleted($brand); 
        
        $brand->delete();
    }

    public function update_brand_status(Brand $brand, bool $isActive): Brand {

        $brand->update(['is_active' => $isActive]);

        Auditor::updated($brand);

        return $brand->fresh();
    }

    public function barcode_generation_page(): array {

        $variants = PartVariant::query()
                                ->with([
                                    'part' => fn ($query) => $query->withTrashed()->select('id', 'name', 'brand_id'),
                                    'part.brand:id,name',
                                ])
                                ->orderBy('sku')
                                ->get()
                                ->map(fn (PartVariant $variant) => $this->transform_variant_for_barcode($variant))
                                ->values();

        return [
                    'variants'     => $variants,
                    'missingCount' => $variants->whereNull('barcode')->count(),
                ];
    }

    public function generate_barcodes(array $variantIds): array {

        return DB::transaction(function () use ($variantIds) {

            $variants = PartVariant::query()
                                    ->whereIn('id', $variantIds)
                                    ->whereNull('barcode')
                                    ->lockForUpdate()
                                    ->get();

            foreach ($variants as $variant) {
                $variant->update(['barcode' => $this->generate_unique_barcode()]);

                Auditor::updated($variant);
            }

            return PartVariant::query()
                                ->whereIn('id', $variantIds)
                                ->with([
                                    'part' => fn ($query) => $query->withTrashed()->select('id', 'name', 'brand_id'),
                                    'part.brand:id,name',
                                ])
                                ->orderBy('sku')
                                ->get()
                                ->map(fn (PartVariant $variant) => $this->transform_variant_for_barcode($variant))
                                ->values()
                                ->all();
        });
    }

    private function transform_variant_for_barcode(PartVariant $variant): array {

        return [
                    'id'      => $variant->id,
                    'part'    => $variant->display_name,
                    'sku'     => $variant->sku,
                    'barcode' => $variant->barcode,
                    'brand'   => $variant->part?->brand?->name,
                    'price'   => (float) $variant->selling_price,
               ];
    }

    private function generate_unique_barcode(): string {

        do {
            $lastSequence = (int) DB::table('part_variants')
                                    ->where('barcode', 'like', '480%')
                                    ->max(DB::raw('CAST(SUBSTRING(barcode, 4) AS UNSIGNED)'));

            $candidate = '480' . str_pad((string) ($lastSequence + 1), 10, '0', STR_PAD_LEFT);
        } while (PartVariant::query()->where('barcode', $candidate)->exists());

        return $candidate;
    }


    private function hydrate_category_node(Category $category, $descendants): array {

        return [

                    'id'          => $category->id,
                    'parent_id'   => $category->parent_id,
                    'name'        => $category->name,
                    'slug'        => $category->slug,
                    'sort_order'  => $category->sort_order,
                    'is_active'   => $category->is_active,
                    'parts_count' => $category->parts_count,
                    'children'    => $descendants->where('parent_id', $category->id)
                                        ->map(fn (Category $child) => $this->hydrate_category_node($child, $descendants))
                                        ->values()
                                        ->all(),
                ];
    }

    private function pagination_meta($paginator): array {

        return [

                    'current_page' => $paginator->currentPage(),
                    'last_page'    => $paginator->lastPage(),
                    'per_page'     => $paginator->perPage(),
                    'total'        => $paginator->total(),
                ];
    }

    private function is_category_descendant(Category $category, string $candidateParentId): bool {

        $current = Category::find($candidateParentId);

        while ($current) {
            if ($current->id === $category->id) {
                return true;
            }

            $current = $current->parent;
        }

        return false;
    }

    private function store_brand_logo(UploadedFile $logo): string {
        return $logo->store('brands/logos', 'public');
    }

    private function delete_brand_logo(Brand $brand): void {

        if ($brand->logo_path) {
            Storage::disk('public')->delete($brand->logo_path);
        }
    }

    private function transform_brand(Brand $brand): array {
        
        return [

            'id'          => $brand->id,
            'name'        => $brand->name,
            'slug'        => $brand->slug,
            'logo_url'    => $brand->logo_path ? asset('storage/' . $brand->logo_path) : null,
            'is_active'   => $brand->is_active,
            'parts_count' => $brand->parts_count,
            
        ];
    }

}