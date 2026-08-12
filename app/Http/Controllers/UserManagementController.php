<?php

namespace App\Http\Controllers;

use App\Http\Requests\UserManagement\UserStoreRequest;
use App\Http\Requests\UserManagement\UserSuspendRequest;
use App\Http\Requests\UserManagement\UserUpdateRoleRequest;
use App\Http\Requests\UserManagement\UserBulkStatusRequest;
use App\Http\Requests\UserManagement\UserBulkDestroyRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use App\Models\User;
use App\Services\UserManagementServices;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class UserManagementController extends Controller {

   public function __construct(public UserManagementServices $user_management_services){}

   public function users_index(): Response {

       $this->authorize('viewAny', User::class);

       ['data' => $users, 'roles' => $roles] = $this->user_management_services->users_index_service();

       return Inertia::render('Users', ['users' => $users, 'roles' => $roles]);
   }

   public function store_user(UserStoreRequest $request): RedirectResponse {

       try {

            $this->user_management_services->users_store_service($request->validated());
            return redirect()->back()->with('success', 'Successfully created a user.');

       } catch (\Exception $e) {

            Log::error('Error creating user: ' . $e->getMessage());
            return redirect()->back()->with('error', 'Error: ' . $e->getMessage());
       }
   }

   public function show_user(User $user): Response {

        $this->authorize('view', $user);

        ['user' => $user_info, 'roles' => $roles] = $this->user_management_services->show_user_info($user);

        return Inertia::render('UserInfo', ['user' => $user_info, 'roles' => $roles]);
   }

   public function system_logs(Request $request): Response {

        $this->authorize('viewAny', \App\Models\ActivityLog::class);

        $filters = $request->only(['q', 'event', 'subject_type', 'causer_id', 'date_range']);

        ['logs' => $logs, 'filters' => $filterOptions, 'stats' => $stats]
             = $this->user_management_services->system_logs_index_service($filters);

        return Inertia::render('SystemLogs', [
             'logs'          => $logs,
             'filterOptions' => $filterOptions,
             'stats'         => $stats,
             'query'         => $filters,
        ]);
   }

   public function update_one_user_status(User $user, UserSuspendRequest $request): RedirectResponse {

       try {

            ['status' => $status] = $request->validated();

            $this->user_management_services->users_update_status_one_service($user, $status);

            return redirect()->back()->with('success', 'Successfully suspend user.');

       } catch (\Exception $e) {

            Log::error('Error updating status: ' . $e->getMessage());
            return redirect()->back()->with('error', "Error: {$e->getMessage()}");
       }
   }

   public function update_one_user_role(User $user, UserUpdateRoleRequest $request): RedirectResponse {

       try {

            ['role' => $roleId] = $request->validated();

            $this->user_management_services->users_update_role_one_service($user, $roleId);

            return redirect()->back()->with('success', 'Successfully updated user role.');

       } catch (RuntimeException $e) {

            throw ValidationException::withMessages([
                 'role' => $e->getMessage(),
            ]);

       } catch (\Exception $e) {

            Log::error('Error updating role: ' . $e->getMessage());
            return redirect()->back()->with('error', 'Error: ' . $e->getMessage());
       }
   }

   public function reset_user_password_link(User $user): RedirectResponse {

       $this->authorize('update', $user);

       try {

          $this->user_management_services->users_send_password_reset_service($user);

          return redirect()->back()->with('success', 'Password reset link sent to ' . $user->fullName . '.');

       } catch (\Exception $e) {

          Log::error('Error sending password reset link: ' . $e->getMessage());
          return redirect()->back()->with('error', 'Error: ' . $e->getMessage());
       }
   }

   public function remove_one_user(User $user): RedirectResponse {

       $this->authorize('delete', $user);

       try {

          $this->user_management_services->users_remove_one_service($user);

          return redirect()->back()->with('success', 'Successfully remove user ' . $user->fullName);

       } catch (RuntimeException $e) {

          throw ValidationException::withMessages([
               'admin' => $e->getMessage(),
          ]);

       } catch (\Exception $e) {

          Log::error('Error removing user: ' . $e->getMessage());
          return redirect()->back()->with('error', 'Error: ' . $e->getMessage());
       }
   }

   public function bulk_update_status(UserBulkStatusRequest $request): RedirectResponse {

          try {

               ['ids' => $ids, 'status' => $status] = $request->validated();

               $this->user_management_services->users_bulk_update_status_service($ids, $status);

               $label = $status === 'suspended' ? 'suspended' : 'activated';

               return redirect()->back()->with('success', 'Successfully ' . $label . ' ' . count($ids) . ' user(s).');

          } catch (\Exception $e) {

               Log::error('Error bulk updating status: ' . $e->getMessage());
               return redirect()->back()->with('error', 'Error: ' . $e->getMessage());
          }
    }

    public function bulk_destroy(UserBulkDestroyRequest $request): RedirectResponse {

          try {

               ['ids' => $ids] = $request->validated();

               $this->user_management_services->users_bulk_remove_service($ids);

               return redirect()->back()->with('success', 'Successfully removed ' . count($ids) . ' user(s).');

          } catch (RuntimeException $e) {

               throw ValidationException::withMessages([
                    'admin' => $e->getMessage(),
               ]);

          } catch (\Exception $e) {

               Log::error('Error bulk removing users: ' . $e->getMessage());
               return redirect()->back()->with('error', 'Error: ' . $e->getMessage());
          }
     }
}