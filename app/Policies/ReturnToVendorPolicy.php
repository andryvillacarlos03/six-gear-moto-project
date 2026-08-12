<?php

namespace App\Policies;

use App\Models\ReturnToVendor;
use App\Models\User;

class ReturnToVendorPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasAnyPermission(['manage_suppliers', 'view_suppliers', 'approve_po']);
    }

    public function view(User $user, ReturnToVendor $returnToVendor): bool {
        return $user->hasAnyPermission(['manage_suppliers', 'view_suppliers', 'approve_po']);
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('manage_suppliers');
    }

    public function update(User $user, ReturnToVendor $returnToVendor): bool {
        return $user->hasPermissionTo('manage_suppliers');
    }

    public function delete(User $user, ReturnToVendor $returnToVendor): bool {
        return $user->hasPermissionTo('manage_suppliers');
    }

    public function approve(User $user, ReturnToVendor $returnToVendor): bool {
        return $user->hasPermissionTo('approve_po');
    }

    public function ship(User $user, ReturnToVendor $returnToVendor): bool {
        return $user->hasPermissionTo('manage_suppliers');
    }
}