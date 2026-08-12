<?php

namespace App\Policies;

use App\Models\ReturnToVendorItem;
use App\Models\User;

class ReturnToVendorItemPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasAnyPermission(['manage_suppliers', 'view_suppliers']);
    }

    public function view(User $user, ReturnToVendorItem $returnToVendorItem): bool {
        return $user->hasAnyPermission(['manage_suppliers', 'view_suppliers']);
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('manage_suppliers');
    }

    public function update(User $user, ReturnToVendorItem $returnToVendorItem): bool {
        return $user->hasPermissionTo('manage_suppliers');
    }

    public function delete(User $user, ReturnToVendorItem $returnToVendorItem): bool {
        return $user->hasPermissionTo('manage_suppliers');
    }
}