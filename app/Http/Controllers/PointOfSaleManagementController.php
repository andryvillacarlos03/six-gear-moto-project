<?php

namespace App\Http\Controllers;

use App\Http\Requests\PointOfSaleManagement\StoreReturnRequest;
use App\Http\Requests\PointOfSaleManagement\StoreSaleRequest;
use App\Models\Sale;
use App\Models\SalesReturn;
use App\Services\PointOfSaleManagementServices;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class PointOfSaleManagementController extends Controller
{
    public function __construct(
        private readonly PointOfSaleManagementServices $posService
    ) {
    }

    public function pos_index(Request $request): Response {

        $this->authorize('viewAny', Sale::class);

        $search = $request->string('q')->toString();

        $categories = $this->posService->getCategoryOptions();
        $category = $request->string('category')->toString();
        $category = in_array($category, $categories, true) ? $category : 'All';

        return Inertia::render('PointOfSale', [
            'products' => $this->posService->searchSellableProducts([
                'q' => $search ?: null,
                'category' => $category,
            ]),
            'categories' => $categories,
            'filters' => [
                'q' => $search,
                'category' => $category,
            ],
            'lastSale' => fn () => session('sale'),
        ]);
    }

    public function pos_lookup_barcode(Request $request): JsonResponse {
        $this->authorize('viewAny', Sale::class);

        $barcode = $request->string('barcode')->toString();

        if ($barcode === '') {
            return response()->json(['product' => null]);
        }

        return response()->json([
            'product' => $this->posService->findProductByBarcode($barcode),
        ]);
    }

    public function store_sale(StoreSaleRequest $request): RedirectResponse {

        $sale = $this->posService->checkout($request->validated(), Auth::id());

        return redirect()
            ->route('pos.index')
            ->with('sale', $this->posService->formatSaleForReceipt($sale));
    }

    public function return_exchange_index(Request $request): Response {
        $this->authorize('viewAny', SalesReturn::class);

        $search = $request->string('q')->toString();
        $receiptId = $request->string('receipt')->toString();

        $dateRange = $request->string('date_range')->toString();
        $dateRange = in_array($dateRange, ['today', '7d', '30d'], true) ? $dateRange : 'all';

        $sort = $request->string('sort')->toString();
        $sort = in_array($sort, ['oldest', 'highest'], true) ? $sort : 'newest';

        $paymentMethod = $request->string('payment_method')->toString();
        $paymentMethod = in_array($paymentMethod, ['cash', 'card', 'gcash'], true) ? $paymentMethod : 'all';

        $filters = [
            'date_range' => $dateRange,
            'sort' => $sort,
            'payment_method' => $paymentMethod,
        ];

        return Inertia::render('ReturnAndExchanges', [
            'receipts' => $this->posService->searchReceipts([
                'q' => $search ?: null,
                ...$filters,
            ]),
            'search' => $search,
            'filters' => $filters,
            'selectedReceipt' => $receiptId
                ? $this->posService->getReceiptForReturn($receiptId)
                : null,
            'lastReturn' => fn () => session('return'),
        ]);
    }

    public function store_return(StoreReturnRequest $request): RedirectResponse {
        
        $salesReturn = $this->posService->processReturn($request->validated(), Auth::id());

        return redirect()
            ->route('return-exchanges.index', ['receipt' => $salesReturn->sale_id])
            ->with('return', $this->posService->formatReturnForConfirmation($salesReturn));
    }
}