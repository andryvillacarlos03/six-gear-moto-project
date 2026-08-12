<?php

namespace App\Policies;

use App\Models\Category;
use App\Models\User;

class CategoryPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function view(User $user, Category $category): bool {
        return $user->hasPermissionTo('view_catalog');
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('create_parts');
    }

    public function update(User $user, Category $category): bool {
        return $user->hasPermissionTo('edit_parts');
    }

    public function delete(User $user, Category $category): bool {
        return $user->hasPermissionTo('edit_parts');
    }
}