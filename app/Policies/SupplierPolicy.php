<?php

namespace App\Policies;

use App\Models\Supplier;
use App\Models\User;

class SupplierPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasPermissionTo('view_suppliers');
    }

    public function view(User $user, Supplier $supplier): bool {
        return $user->hasPermissionTo('view_suppliers');
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('manage_suppliers');
    }

    public function update(User $user, Supplier $supplier): bool {
        return $user->hasPermissionTo('manage_suppliers');
    }

    public function delete(User $user, Supplier $supplier): bool {
        return $user->hasPermissionTo('manage_suppliers');
    }
}