<?php

namespace App\Policies;

use App\Models\SalesReturnItem;
use App\Models\User;

class SalesReturnItemPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasAnyPermission(['process_returns', 'view_reports']);
    }

    public function view(User $user, SalesReturnItem $salesReturnItem): bool {
        return $user->hasAnyPermission(['process_returns', 'view_reports']);
    }

    public function create(User $user): bool {
        return $user->hasPermissionTo('process_returns');
    }

    public function update(User $user, SalesReturnItem $salesReturnItem): bool {
        return false;
    }

    public function delete(User $user, SalesReturnItem $salesReturnItem): bool {
        return false;
    }
}