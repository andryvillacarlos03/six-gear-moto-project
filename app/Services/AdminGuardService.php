<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class AdminGuardService
{
    protected const ADMIN_ROLE = 'admin';


    public function assignRoleSafely(User $user, string $roleName): void {
        DB::transaction(function () use ($user, $roleName) {

            $otherAdmin = User::role(self::ADMIN_ROLE)
                                ->where('id', '!=', $user->id)
                                ->lockForUpdate()
                                ->first();

            $isCurrentlyAdmin = $user->hasRole(self::ADMIN_ROLE);
            $isAssigningAdmin = $roleName === self::ADMIN_ROLE;

            if ($isAssigningAdmin && ! $isCurrentlyAdmin && $otherAdmin) {
                throw new RuntimeException('There can only be one Admin account. Remove the existing admin\'s role first.');
            }

            $user->syncRoles([$roleName]);
        });
    }

    public function guardDeletion(User $user): void {
        
        if ($user->hasRole(self::ADMIN_ROLE)) {
            $stillHasAdmin = User::role(self::ADMIN_ROLE)
                ->where('id', '!=', $user->id)
                ->exists();

            if (! $stillHasAdmin) {
                throw new RuntimeException('This is the only Admin account and can\'t be deleted. Assign Admin to someone else first.');
            }
        }
    }
}