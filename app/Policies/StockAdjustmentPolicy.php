<?php

namespace App\Policies;

use App\Models\StockAdjustment;
use App\Models\User;

class StockAdjustmentPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasAnyPermission(['adjust_stock', 'view_activity_logs']);
    }

    public function view(User $user, StockAdjustment $stockAdjustment): bool {
        return $user->hasAnyPermission(['adjust_stock', 'view_activity_logs']);
    }
    
    public function create(User $user): bool {
        return $user->hasPermissionTo('adjust_stock');
    }

    // The ledger is an audit trail — entries are immutable once written,
    // even for users who can create new ones.
    public function update(User $user, StockAdjustment $stockAdjustment): bool {
        return false;
    }

    public function delete(User $user, StockAdjustment $stockAdjustment): bool {
        return false;
    }
}