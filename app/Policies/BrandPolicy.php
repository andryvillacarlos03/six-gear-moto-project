<?php

namespace App\Policies;

use App\Models\Brand;
use App\Models\User;

class BrandPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function view(User $user, Brand $brand): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('create_parts');
    }

    public function update(User $user, Brand $brand): bool {
        return $user->hasPermissionTo('edit_parts');
    }

    public function delete(User $user, Brand $brand): bool {
        return $user->hasPermissionTo('edit_parts');
    }
}