<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProcurementAndSupplierManagement\StoreGoodsReceiptRequest;
use App\Http\Requests\ProcurementAndSupplierManagement\StorePurchaseOrderRequest;
use App\Http\Requests\ProcurementAndSupplierManagement\StoreReturnToVendorRequest;
use App\Http\Requests\ProcurementAndSupplierManagement\StoreSupplierRequest;
use App\Http\Requests\ProcurementAndSupplierManagement\UpdateSupplierRequest;
use App\Models\PurchaseOrder;
use App\Models\ReturnToVendor;
use App\Models\Supplier;
use App\Services\ProcurementAndSupplierManagementServices;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProcurementAndSupplierManagementController extends Controller
{
    public function __construct(private readonly ProcurementAndSupplierManagementServices $procurement_and_supplier_management_services) {}

    public function supplier_directory_index(): Response {

        $this->authorize('viewAny', Supplier::class);

        return Inertia::render(
            'SupplierDirectory',
            $this->procurement_and_supplier_management_services->supplier_directory_service()
        );
    }

    public function supplier_store(StoreSupplierRequest $request): RedirectResponse {

        $this->procurement_and_supplier_management_services->supplier_store_service($request->validated());

        return back()->with('success', 'Supplier added.');
    }

    public function supplier_update(UpdateSupplierRequest $request, Supplier $supplier): RedirectResponse {

        $this->procurement_and_supplier_management_services->supplier_update_service($supplier, $request->validated());

        return back()->with('success', 'Supplier updated.');
    }

    public function supplier_update_status(Request $request, Supplier $supplier): RedirectResponse {

        $this->authorize('update', $supplier);

        $validated = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        $this->procurement_and_supplier_management_services->supplier_update_status_service(
            $supplier,
            $validated['is_active']
        );

        return back()->with('success', 'Supplier status updated.');
    }

    public function supplier_remove(Supplier $supplier): RedirectResponse {

        $this->authorize('delete', $supplier);

        $this->procurement_and_supplier_management_services->supplier_remove_service($supplier);

        return back()->with('success', 'Supplier removed.');
    }

    public function purchase_order_creation(): Response {

        $this->authorize('create', PurchaseOrder::class);

        return Inertia::render(
            'PurchaseOrderCreation',
            $this->procurement_and_supplier_management_services->purchase_order_creation_service()
        );
    }

    public function purchase_order_store(StorePurchaseOrderRequest $request): RedirectResponse {

        $purchaseOrder = $this->procurement_and_supplier_management_services->purchase_order_store_service(
            $request->validated(),
            $request->user()?->id
        );

        return back()->with(
            'success',
            $purchaseOrder->status === PurchaseOrder::STATUS_ORDERED
                ? "Purchase order {$purchaseOrder->po_number} placed."
                : "Purchase order {$purchaseOrder->po_number} saved as draft."
        );
    }

    public function purchase_order_send_email(PurchaseOrder $purchase_order): RedirectResponse {

        $this->authorize('update', $purchase_order);

        try {
            $this->procurement_and_supplier_management_services->purchase_order_send_email_service($purchase_order);
        } catch (ValidationException $exception) {
            return back()->withErrors($exception->errors());
        }

        return back()->with('success', "Purchase order {$purchase_order->po_number} emailed to the supplier.");
    }

    public function goods_receipt_index(): Response {

        $this->authorize('viewAny', PurchaseOrder::class);

        return Inertia::render(
            'GoodsReceipt',
            $this->procurement_and_supplier_management_services->goods_receipt_index_service()
        );
    }

    public function goods_receipt_store(StoreGoodsReceiptRequest $request, PurchaseOrder $purchase_order): RedirectResponse {

        $this->procurement_and_supplier_management_services->goods_receipt_store_service(
            $purchase_order,
            $request->validated(),
            $request->user()?->id
        );

        return back()->with('success', "Receipt recorded for {$purchase_order->po_number}.");
    }

    public function return_vendor_index(): Response {

        $this->authorize('viewAny', ReturnToVendor::class);

        return Inertia::render(
            'ReturnToVendor',
            $this->procurement_and_supplier_management_services->return_vendor_index_service()
        );
    }

    public function return_vendor_store(StoreReturnToVendorRequest $request): RedirectResponse {

        $created = $this->procurement_and_supplier_management_services->return_vendor_store_service(
            $request->validated(),
            $request->user()?->id
        );

        $message = $created->count() > 1
            ? "{$created->count()} returns created (items were split across suppliers)."
            : 'Return to vendor created.';

        return back()->with('success', $message);
    }

    public function return_vendor_approve(ReturnToVendor $return_to_vendor): RedirectResponse {

        $this->authorize('approve', $return_to_vendor);

        try {
            $this->procurement_and_supplier_management_services->return_vendor_approve_service($return_to_vendor);
        } catch (ValidationException $exception) {
            return back()->withErrors($exception->errors());
        }

        return back()->with('success', "Return {$return_to_vendor->rtv_number} approved and marked shipped.");
    }

    public function return_vendor_reject(Request $request, ReturnToVendor $return_to_vendor): RedirectResponse {

        $this->authorize('approve', $return_to_vendor);

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $this->procurement_and_supplier_management_services->return_vendor_reject_service(
                $return_to_vendor,
                $validated['reason'] ?? null,
                $request->user()?->id
            );
        } catch (ValidationException $exception) {
            return back()->withErrors($exception->errors());
        }

        return back()->with('success', "Return {$return_to_vendor->rtv_number} rejected — stock restored.");
    }

    public function return_vendor_complete(ReturnToVendor $return_to_vendor): RedirectResponse {

        $this->authorize('ship', $return_to_vendor);

        try {
            $this->procurement_and_supplier_management_services->return_vendor_complete_service($return_to_vendor);
        } catch (ValidationException $exception) {
            return back()->withErrors($exception->errors());
        }

        return back()->with('success', "Return {$return_to_vendor->rtv_number} marked completed.");
    }

    public function return_vendor_send_email(ReturnToVendor $return_to_vendor): RedirectResponse {

        $this->authorize('update', $return_to_vendor);

        try {
            $this->procurement_and_supplier_management_services->return_vendor_send_email_service($return_to_vendor);
        } catch (ValidationException $exception) {
            return back()->withErrors($exception->errors());
        }

        return back()->with('success', "Return notice emailed to {$return_to_vendor->supplier?->name}.");
    }
}