<?php

namespace App\Http\Controllers;

use App\Http\Requests\InventoryManagement\AdjustStockRequest;
use App\Http\Requests\InventoryManagement\CompatibilityMatrixRequest;
use App\Http\Requests\InventoryManagement\GenerateBarcodesRequest;
use App\Http\Requests\InventoryManagement\StoreBrandRequest;
use App\Http\Requests\InventoryManagement\StoreCategoryRequest;
use App\Http\Requests\InventoryManagement\StorePartRequest;
use App\Http\Requests\InventoryManagement\UpdateBrandRequest;
use App\Http\Requests\InventoryManagement\UpdateCategoryRequest;
use App\Http\Requests\InventoryManagement\UpdatePartRequest;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Part;
use App\Models\PartVariant;
use App\Models\StockAdjustment;
use App\Services\InventoryManagementServices;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class InventoryManagementController extends Controller
{
    public function __construct(
        private readonly InventoryManagementServices $inventoryManagementServices
    ) {
    }

    public function masterfile_index(): Response {

        $this->authorize('viewAny', Part::class);

        return Inertia::render('MasterFileList', $this->inventoryManagementServices->parts_master_file());
    }

    public function store_part(StorePartRequest $request): RedirectResponse {

        $this->inventoryManagementServices->store_part($request->validated());

        return back()->with('success', 'Part added to the masterfile.');
    }

    public function update_part(UpdatePartRequest $request, Part $part): RedirectResponse {

        $updated = $this->inventoryManagementServices->update_part($part, $request->validated());

        return back()->with('success', "\"{$updated['name']}\" was updated.");
    }

    public function remove_part(Part $part): RedirectResponse {

        $this->authorize('delete', $part);

        $name = $part->name;
        $this->inventoryManagementServices->destroy_part($part);

        return back()->with('success', "\"{$name}\" was archived.");
    }

    public function update_part_status(Request $request, Part $part): RedirectResponse {

        $this->authorize('update', $part);

        $validated = $request->validate(['is_active' => ['required', 'boolean']]);

        $this->inventoryManagementServices->update_part_status($part, $validated['is_active']);

        return back()->with('success', 'Status updated.');
    }

    public function adjust_stock(AdjustStockRequest $request, PartVariant $variant): RedirectResponse {

        $data = $request->validated();

        $this->inventoryManagementServices->adjust_stock(
            $variant,
            (int) $data['quantity_change'],
            $data['reason'],
            $data['notes'] ?? null,
            $request->user()?->id
        );

        return back()->with('success', 'Stock adjusted.');
    }

    public function compatibility_matrix(CompatibilityMatrixRequest $request): Response {

        return Inertia::render(
            'CompatibilityMatrix',
            $this->inventoryManagementServices->compatibility_matrix_page($request->validated())
        );
    }

    public function catalog_setup_index(Request $request): Response {

        $this->authorize('viewAny', Category::class);
        $this->authorize('viewAny', Brand::class);

        return Inertia::render('CategoryBrandSetup', $this->inventoryManagementServices->catalog_setup_page(
            (int) $request->input('category_page', 1),
            (int) $request->input('brand_page', 1)
        ));
    }

    public function store_category(StoreCategoryRequest $request): RedirectResponse {

        $this->inventoryManagementServices->store_category($request->validated());

        return back()->with('success', 'Category added.');
    }

    public function update_category(UpdateCategoryRequest $request, Category $category): RedirectResponse {

        $updated = $this->inventoryManagementServices->update_category($category, $request->validated());

        return back()->with('success', "\"{$updated->name}\" was updated.");
    }

    public function remove_category(Category $category): RedirectResponse {

        $this->authorize('delete', $category);

        $name = $category->name;
        $this->inventoryManagementServices->destroy_category($category);

        return back()->with('success', "\"{$name}\" was deleted.");
    }

    public function update_category_status(Request $request, Category $category): RedirectResponse {

        $this->authorize('update', $category);

        $validated = $request->validate(['is_active' => ['required', 'boolean']]);

        $this->inventoryManagementServices->update_category_status($category, $validated['is_active']);

        return back()->with('success', 'Status updated.');
    }

    public function store_brand(StoreBrandRequest $request): RedirectResponse {

        $this->inventoryManagementServices->store_brand($request->validated());

        return back()->with('success', 'Brand added.');
    }

    public function update_brand(UpdateBrandRequest $request, Brand $brand): RedirectResponse {

        $updated = $this->inventoryManagementServices->update_brand($brand, $request->validated());

        return back()->with('success', "\"{$updated->name}\" was updated.");
    }

    public function remove_brand(Brand $brand): RedirectResponse {

        $this->authorize('delete', $brand);

        $name = $brand->name;
        $this->inventoryManagementServices->destroy_brand($brand);

        return back()->with('success', "\"{$name}\" was deleted.");
    }

    public function update_brand_status(Request $request, Brand $brand): RedirectResponse {

        $this->authorize('update', $brand);

        $validated = $request->validate(['is_active' => ['required', 'boolean']]);

        $this->inventoryManagementServices->update_brand_status($brand, $validated['is_active']);

        return back()->with('success', 'Status updated.');
    }

    public function stock_adjustment_ledger(Request $request): Response {

        $this->authorize('viewAny', StockAdjustment::class);

        $filters = $request->only(['q', 'reasons', 'user_id', 'date_range']);
        
        $data = $this->inventoryManagementServices->stock_adjustments_index_service($filters);
 
        $data['filters'] = $filters;

        return Inertia::render('StockAdjustmentLedger', $data);
    }

    public function store_stock_adjustment(Request $request): RedirectResponse {

        $this->authorize('create', StockAdjustment::class);

        $validated = $request->validate([
            'variant_id' => ['required', 'exists:part_variants,id'],
            'reason'     => ['required', 'string', Rule::in([
                                                        StockAdjustment::REASON_MANUAL_COUNT,
                                                        StockAdjustment::REASON_RETURN,
                                                        StockAdjustment::REASON_DAMAGE,
                                                    ])],
            'quantity'   => ['required', 'numeric'],
            'mode'       => ['nullable', 'string', 'in:count,delta'],
            'notes'      => ['nullable', 'string'],
        ]);

        $this->inventoryManagementServices->store_manual_stock_adjustment_service(
            $validated, 
            $request->user()?->id
        );

        return back()->with('success', 'Adjustment recorded successfully.');
    }

    public function stock_adjustment_variant_history(PartVariant $variant) {

        $this->authorize('viewAny', StockAdjustment::class);

        $data = $this->inventoryManagementServices->stock_adjustment_variant_history_service($variant);
        
        return response()->json($data);
    }

    public function barcode_generation(): Response {

        $this->authorize('viewAny', PartVariant::class);

        return Inertia::render('BarcodeGeneration', $this->inventoryManagementServices->barcode_generation_page());
    }

    public function generate_barcodes(GenerateBarcodesRequest $request): RedirectResponse {

        $generated = count($this->inventoryManagementServices->generate_barcodes($request->validated()['variant_ids']));

        return back()->with('success', $generated > 0
            ? "{$generated} barcode(s) generated."
            : 'Selected variants already have barcodes.');
    }
}