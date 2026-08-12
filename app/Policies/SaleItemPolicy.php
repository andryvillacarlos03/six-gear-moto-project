<?php

namespace App\Policies;

use App\Models\SaleItem;
use App\Models\User;

class SaleItemPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasAnyPermission(['process_sales', 'view_reports']);
    }

    public function view(User $user, SaleItem $saleItem): bool {
        return $user->id === $saleItem->sale?->user_id || $user->hasPermissionTo('view_reports');
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('process_sales');
    }

    public function update(User $user, SaleItem $saleItem): bool {
        return false;
    }

    public function delete(User $user, SaleItem $saleItem): bool {
        return false;
    }
}