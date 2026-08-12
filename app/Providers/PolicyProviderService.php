<?php

namespace App\Providers;

use App\Models\ActivityLog;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Compatibility;
use App\Models\Part;
use App\Models\PartVariant;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\ReturnToVendor;
use App\Models\ReturnToVendorItem;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SalesReturn;
use App\Models\SalesReturnItem;
use App\Models\Stock;
use App\Models\StockAdjustment;
use App\Models\Supplier;
use App\Models\User;
use App\Policies\ActivityLogPolicy;
use App\Policies\BrandPolicy;
use App\Policies\CategoryPolicy;
use App\Policies\CompatibilityPolicy;
use App\Policies\PartPolicy;
use App\Policies\PartVariantPolicy;
use App\Policies\PurchaseOrderItemPolicy;
use App\Policies\PurchaseOrderPolicy;
use App\Policies\ReturnToVendorItemPolicy;
use App\Policies\ReturnToVendorPolicy;
use App\Policies\SaleItemPolicy;
use App\Policies\SalePolicy;
use App\Policies\SalesReturnItemPolicy;
use App\Policies\SalesReturnPolicy;
use App\Policies\StockAdjustmentPolicy;
use App\Policies\StockPolicy;
use App\Policies\SupplierPolicy;
use App\Policies\UserPolicy;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;

class PolicyProviderService extends ServiceProvider {

    protected $policies = [
        User::class => UserPolicy::class,

        Brand::class => BrandPolicy::class,
        Category::class => CategoryPolicy::class,
        Compatibility::class => CompatibilityPolicy::class,
        Part::class => PartPolicy::class,
        PartVariant::class => PartVariantPolicy::class,

        Supplier::class => SupplierPolicy::class,
        PurchaseOrder::class => PurchaseOrderPolicy::class,
        PurchaseOrderItem::class => PurchaseOrderItemPolicy::class,
        ReturnToVendor::class => ReturnToVendorPolicy::class,
        ReturnToVendorItem::class => ReturnToVendorItemPolicy::class,

        Sale::class => SalePolicy::class,
        SaleItem::class => SaleItemPolicy::class,
        SalesReturn::class => SalesReturnPolicy::class,
        SalesReturnItem::class => SalesReturnItemPolicy::class,

        Stock::class => StockPolicy::class,
        StockAdjustment::class => StockAdjustmentPolicy::class,

        ActivityLog::class => ActivityLogPolicy::class,
    ];

    public function boot(): void {

        $this->registerPolicies();
    }
}