<?php

namespace App\Policies;

use App\Models\Stock;
use App\Models\User;

class StockPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function view(User $user, Stock $stock): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function create(User $user): bool {
        return false;
    }

    public function update(User $user, Stock $stock): bool {
        return $user->hasPermissionTo('adjust_stock');
    }

    public function delete(User $user, Stock $stock): bool {
        return false;
    }
}