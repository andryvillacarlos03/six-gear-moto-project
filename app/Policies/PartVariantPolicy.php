<?php

namespace App\Policies;

use App\Models\PartVariant;
use App\Models\User;

class PartVariantPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function view(User $user, PartVariant $partVariant): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('create_parts');
    }

    public function update(User $user, PartVariant $partVariant): bool {
        return $user->hasPermissionTo('edit_parts');
    }

    public function delete(User $user, PartVariant $partVariant): bool {
        return $user->hasPermissionTo('edit_parts');
    }

    public function restore(User $user, PartVariant $partVariant): bool {
        return $user->hasPermissionTo('edit_parts');
    }

    public function forceDelete(User $user, PartVariant $partVariant): bool {
        return false;
    }
}