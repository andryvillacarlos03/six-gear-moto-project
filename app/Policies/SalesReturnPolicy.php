<?php

namespace App\Policies;

use App\Models\SalesReturn;
use App\Models\User;

class SalesReturnPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasAnyPermission(['process_returns', 'view_reports']);
    }

    public function view(User $user, SalesReturn $salesReturn): bool {
        return $user->id === $salesReturn->user_id || $user->hasPermissionTo('view_reports');
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('process_returns');
    }

    public function update(User $user, SalesReturn $salesReturn): bool {
        return false;
    }

    public function delete(User $user, SalesReturn $salesReturn): bool {
        return false;
    }

    public function void(User $user, SalesReturn $salesReturn): bool {
        return $user->hasPermissionTo('process_returns');
    }
}