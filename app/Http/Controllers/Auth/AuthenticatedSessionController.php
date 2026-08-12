<?php

namespace App\Http\Controllers\Auth;

use App\Helper\Auditor;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/Login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        $user = $request->user();

        Auditor::log($user, 'login', [
            'attributes' => ['ip' => $request->ip()],
        ], $user);

        $defaultRoute = match (true) {
            $user->hasRole('admin') => route('analytics.dashboard', absolute: false),
            $user->hasRole('Store Manager') => route('analytics.dashboard', absolute: false),
            $user->hasRole('Inventory Clerk') => route('inventory.master-file', absolute: false),
            $user->hasRole('Cashier') => route('pos.index', absolute: false),
            default => route('users.index', absolute: false),
        };

        return redirect()->intended($defaultRoute);
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $user = Auth::guard('web')->user();

        if ($user instanceof User) {
            $user->forceFill(['last_active' => now()])->save();

            Auditor::log($user, 'logout', [
                'attributes' => ['ip' => $request->ip(), 'last_active' => $user->last_active],
            ], $user);
        }

        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return redirect('/');
    }
}