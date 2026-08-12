<?php
namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;
use Illuminate\Support\Facades\Cache;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id'                => $user->id,
                    'name'              => $user->fullName,
                    'first_name'        => $user->first_name,
                    'middle_name'       => $user->middle_name,
                    'last_name'         => $user->last_name,
                    'phone_number'      => $user->phone_number,
                    'email'             => $user->email,
                    'email_verified_at' => $user->email_verified_at,
                    'status'            => $user->status ?? 'active',
                    'roles' => Cache::remember(
                        "user_{$user->id}_roles_{$user->updated_at?->timestamp}", 
                        now()->addHours(24), 
                        fn() => $user->getRoleNames()->toArray()
                    ),
                    'permissions' => Cache::remember(
                        "user_{$user->id}_permissions_{$user->updated_at?->timestamp}", 
                        now()->addHours(24), 
                        fn() => $user->getAllPermissions()->pluck('name')->toArray()
                    ),
                ] : null,
            ],
        ];
    }
}