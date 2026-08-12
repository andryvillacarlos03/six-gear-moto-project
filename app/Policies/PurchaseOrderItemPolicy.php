<?php

namespace App\Policies;

use App\Models\PurchaseOrderItem;
use App\Models\User;

class PurchaseOrderItemPolicy {

    public function before(User $user, string $ability): bool|null {
        if ($user->hasRole('admin')) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool {
        return $user->hasAnyPermission(['create_po', 'approve_po', 'receive_delivery']);
    }

    public function view(User $user, PurchaseOrderItem $purchaseOrderItem): bool {
        return $user->hasAnyPermission(['create_po', 'approve_po', 'receive_delivery']);
    }


    public function create(User $user): bool {
        return $user->hasPermissionTo('create_po');
    }

    public function update(User $user, PurchaseOrderItem $purchaseOrderItem): bool {
        return $user->hasPermissionTo('create_po');
    }

    public function delete(User $user, PurchaseOrderItem $purchaseOrderItem): bool {
        return $user->hasPermissionTo('create_po');
    }

    public function receive(User $user, PurchaseOrderItem $purchaseOrderItem): bool {
        return $user->hasPermissionTo('receive_delivery');
    }
}