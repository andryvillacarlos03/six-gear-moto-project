<?php

namespace App\Policies;

use App\Models\Part;
use App\Models\User;

class PartPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('Super Admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function view(User $user, Part $part): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('create_parts');
    }

    public function update(User $user, Part $part): bool {
        return $user->hasPermissionTo('edit_parts');
    }

    public function delete(User $user, Part $part): bool {
        return $user->hasPermissionTo('edit_parts');
    }

    public function restore(User $user, Part $part): bool {
        return $user->hasPermissionTo('edit_parts');
    }

    // Permanent deletion bypasses soft-delete history entirely — reserved
    // for Super Admin only via before(), so every other role is denied.
    public function forceDelete(User $user, Part $part): bool {
        return false;
    }

    // Pricing and supplier cost data are more sensitive than general part
    // details, so this is checked separately from view() at the point
    // where cost/margin fields are actually rendered.
    public function viewCosts(User $user, Part $part): bool {
        return $user->hasPermissionTo('view_costs');
    }
}