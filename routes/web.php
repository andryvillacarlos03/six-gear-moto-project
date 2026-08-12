<?php

use App\Http\Controllers\AnalyticsAndReportingController;
use App\Http\Controllers\InventoryManagementController;
use App\Http\Controllers\PointOfSaleManagementController;
use App\Http\Controllers\ProcurementAndSupplierManagementController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\UserManagementController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', fn() => Inertia::render('Auth/Login'));

Route::middleware(['auth', 'verified'])->group(function () {
   
Route::controller(UserManagementController::class)->group(function () {

    Route::get('/users-list', 'users_index')->name('users.index');
    Route::post('/user-create', 'store_user')->name('users.store');
    Route::patch('/user-update-status/{user}', 'update_one_user_status')->name('users.update-status');
    Route::patch('/user-update-role/{user}', 'update_one_user_role')->name('users.update-role');
    Route::delete('/user-delete/{user}', 'remove_one_user')->name('users.destroy');
    Route::get('/user/{user}', 'show_user')->name('users.view');
    Route::patch('/users-bulk-status', 'bulk_update_status')->name('users.bulk-status');
    Route::delete('/users-bulk-destroy', 'bulk_destroy')->name('users.bulk-destroy');
    Route::get('/system-logs', 'system_logs')->name('system-logs.index');
    Route::post('/users/{user}/reset-password','reset_user_password_link')->name('users.reset-password-link');

});


Route::controller(InventoryManagementController::class)->group(function () {

    Route::get('/master-file', 'masterfile_index')->name('inventory.master-file');
    Route::post('/master-file', 'store_part')->name('inventory.master-file.store');
    Route::patch('/master-file/{part}', 'update_part')->name('inventory.master-file.update');
    Route::delete('/master-file/{part}', 'remove_part')->name('inventory.master-file.destroy');
    Route::put('/master-file/{part}/status', 'update_part_status')->name('inventory.master-file.status');
    Route::post('/master-file/variants/{variant}/adjust-stock', 'adjust_stock')->name('inventory.master-file.adjust-stock');
    Route::get('/compatibility-matrix', 'compatibility_matrix')->name('inventory.compatibility-matrix');

    Route::get('/catalog-setup', 'catalog_setup_index')->name('inventory.catalog-setup');

    Route::post('/categories', 'store_category')->name('inventory.categories.store');
    Route::patch('/categories/{category}', 'update_category')->name('inventory.categories.update');
    Route::delete('/categories/{category}', 'remove_category')->name('inventory.categories.destroy');
    Route::patch('/categories/{category}/status', 'update_category_status')->name('inventory.categories.status');

    Route::post('/brands', 'store_brand')->name('inventory.brands.store');
    Route::patch('/brands/{brand}', 'update_brand')->name('inventory.brands.update');
    Route::delete('/brands/{brand}', 'remove_brand')->name('inventory.brands.destroy');
    Route::patch('/brands/{brand}/status', 'update_brand_status')->name('inventory.brands.status');

    Route::get('/stock-adjustment-ledger', 'stock_adjustment_ledger')->name('inventory.stock-adjustments.index');
    Route::post('/stock-adjustment-ledger', 'store_stock_adjustment')->name('inventory.stock-adjustments.store');
    Route::get('/stock-adjustment-ledger/variants/{variant}/history', 'stock_adjustment_variant_history')->name('inventory.stock-adjustments.variant-history');

    Route::get('/barcode-generation', 'barcode_generation')->name('inventory.barcode-generation');
    Route::post('/barcode-generation/generate', 'generate_barcodes')->name('inventory.barcode-generation.generate');
});

Route::controller(ProcurementAndSupplierManagementController::class)->group(function () {

    Route::get('/suppliers-directory', 'supplier_directory_index')->name('supplier-directory.index');
    Route::post('/suppliers-directory', 'supplier_store')->name('procurement.suppliers.store');
    Route::put('/suppliers-directory/{supplier}', 'supplier_update')->name('procurement.suppliers.update');
    Route::patch('/suppliers-directory/{supplier}/status', 'supplier_update_status')->name('procurement.suppliers.status');
    Route::delete('suppliers-directory/{supplier}', 'supplier_remove')->name('procurement.suppliers.remove');

    
    Route::get('/purchase-orders', 'purchase_order_creation')->name('purchase-orders.index');
    Route::post('/purchase-orders', 'purchase_order_store')->name('purchase-orders.store');
    Route::post('/purchase-orders/{purchase_order}/send', 'purchase_order_send_email')->name('purchase-orders.send');
    Route::patch('/purchase-orders/{purchase_order}/cancel', 'purchase_order_cancel')->name('purchase-orders.cancel');


    Route::get('/goods-receipt', 'goods_receipt_index')->name('goods-receipt.index');
    Route::post('/goods-receipts/{purchase_order}', 'goods_receipt_store')->name('procurement.goods-receipts.store');

    Route::get('/return-to-vendor', 'return_vendor_index')->name('return-vendor.index');
    Route::post('/return-to-vendor', 'return_vendor_store')->name('procurement.return-vendor.store');
    Route::patch('/return-to-vendor/{return_to_vendor}/approve', 'return_vendor_approve')->name('procurement.return-vendor.approve');
    Route::patch('/return-to-vendor/{return_to_vendor}/reject', 'return_vendor_reject')->name('procurement.return-vendor.reject');
    Route::patch('/return-to-vendor/{return_to_vendor}/complete', 'return_vendor_complete')->name('procurement.return-vendor.complete');
    Route::post('/return-to-vendor/{return_to_vendor}/send', 'return_vendor_send_email')->name('procurement.return-vendor.send');

    
});

Route::controller(PointOfSaleManagementController::class)->group(function () {

   Route::get('/pos', 'pos_index')->name('pos.index');
   Route::post('/pos/sales', 'store_sale')->name('pos.sales.store');
   Route::get('/return-exchanges', 'return_exchange_index')->name('return-exchanges.index');
   Route::post('/pos/returns', 'store_return')->name('pos.returns.store');
});

Route::controller(AnalyticsAndReportingController::class)
  ->group(function () {

   Route::get('/executive-dashboard', 'executive_dashboard')->name('analytics.dashboard');
   Route::get('/low-stock-alerts', 'low_stock_alerts')->name('analytics.low-stock');
   Route::get('/movement-analysis', 'movement_analysis')->name('analytics.movement');
   Route::get('/sales-ledger', 'sales_ledger')->name('analytics.sales-ledger');

});


});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';