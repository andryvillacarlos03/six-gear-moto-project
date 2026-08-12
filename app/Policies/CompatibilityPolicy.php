<?php

namespace App\Policies;

use App\Models\Compatibility;
use App\Models\User;

class CompatibilityPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function view(User $user, Compatibility $compatibility): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('manage_compatibility');
    }

    public function update(User $user, Compatibility $compatibility): bool {
        return $user->hasPermissionTo('manage_compatibility');
    }

    public function delete(User $user, Compatibility $compatibility): bool {
        return $user->hasPermissionTo('manage_compatibility');
    }
}