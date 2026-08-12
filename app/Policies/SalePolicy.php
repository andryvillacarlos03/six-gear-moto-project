<?php

namespace App\Policies;

use App\Models\Sale;
use App\Models\User;

class SalePolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasAnyPermission(['process_sales', 'view_reports']);
    }

    public function view(User $user, Sale $sale): bool {
        return $user->id === $sale->user_id || $user->hasPermissionTo('view_reports');
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('process_sales');
    }

    public function update(User $user, Sale $sale): bool {
        return false;
    }

    public function delete(User $user, Sale $sale): bool {
        return false;
    }

    public function void(User $user, Sale $sale): bool {
        return $user->hasPermissionTo('void_sales');
    }

    public function applyDiscount(User $user, Sale $sale): bool {
        return $user->hasPermissionTo('apply_discounts');
    }
}