<?php 

namespace App\Services;

use App\Mail\AccountSetupMail;
use App\Mail\PasswordResetMail;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Spatie\Permission\Models\Role;
use Illuminate\Support\Str;
use App\Helper\Auditor;

class UserManagementServices {

    public function __construct(protected AdminGuardService $admin_guard) {}
   
    public function users_index_service(): array {

         $users = User::with('roles')
                      ->paginate(10)
                      ->through(function ($user) {
                            return [

                                 'id'          => $user->id,
                                 'name'        => $user->fullName,
                                 'email'       => $user->email,
                                 'status'      => $user->status,
                                 'last_active' => $user->last_active,
                                 'date_added'  => $user->created_at,
                                 'roles'       => $user->roles->pluck('name')
                            ];
                      });

          $roles = Role::select('id', 'name')->get();
                      

         return ['data' => $users, 'roles' => $roles];
    }

      public function users_store_service(array $data): void {

          $user = DB::transaction(function () use ($data) {

               $newUser = User::create([

                                   'first_name'   => fake()->firstName(),
                                   'last_name'    => fake()->lastName(),
                                   'middle_name'  => fake()->boolean(60) ? fake()->firstName() : null,
                                   'phone_number' => fake()->numerify('###########'),
                                   'email'        => $data['email'],
                                   'password'     => Hash::make(Str::random(40)),

                                ]);

               $newUser->assignRole($data['role']);

               Auditor::created($newUser);

               return $newUser;
          });

          $this->send_account_setup_email($user);
    }

     public function show_user_info(User $user): array {

          $roles = Role::select('id', 'name')->get();

          $data = $user->only(['id', 'first_name', 'last_name', 'middle_name', 'phone_number', 'email', 'status']);
          $data['role_id']   = $user->roles->first()?->id;
          $data['role_name'] = $user->roles->first()?->name;

          return ['user' => $data, 'roles' => $roles];
     }

    public function users_update_status_one_service(User $user, string $status_data): void {

          $oldStatus = $user->status;

          $user->update([
                          'status' => $status_data,
                        ]);

          Auditor::statusChanged($user, $oldStatus, $status_data);
    }

    public function users_update_role_one_service(User $user, int $roleId): void {
     
          $role = Role::findOrFail($roleId);

          $oldRole = $user->getRoleNames()->first();

          $this->admin_guard->assignRoleSafely($user, $role->name);

          if ($oldRole !== $role->name) {
               $user->touch();

               app(\Spatie\Permission\PermissionRegistrar::class)->forgetCachedPermissions();

               Auditor::log($user, 'updated', [
                    'attributes' => ['role' => $role->name],
                    'old'        => ['role' => $oldRole],
               ]);
          }
     }

     public function users_send_password_reset_service(User $user): void {

          $token = Password::createToken($user);

          Mail::to($user->email)->send(new PasswordResetMail($user, $token));

          Auditor::log($user, 'updated', [
               'attributes' => ['password_reset_sent' => true],
          ]);
     }

     public function users_remove_one_service(User $user): void {

          $this->admin_guard->guardDeletion($user);

          Auditor::deleted($user);

          $user->delete();

     }

    public function users_bulk_update_status_service(array $userIds, string $status): void {

         DB::transaction(function () use ($userIds, $status) {

               $users = User::whereIn('id', $userIds)->get();

               foreach ($users as $user) {
                    $oldStatus = $user->status;
                    $user->update(['status' => $status]);
                    Auditor::statusChanged($user, $oldStatus, $status);
               }
          });
    }

     public function users_bulk_remove_service(array $userIds): void {

          DB::transaction(function () use ($userIds) {
               foreach (User::whereIn('id', $userIds)->get() as $user) {
                    $this->admin_guard->guardDeletion($user);
                    Auditor::deleted($user);
               }
               User::whereIn('id', $userIds)->delete();
          });

     }

     private const LOGS_PER_PAGE = 20;

     public function system_logs_index_service(array $filters = []): array {

          $query = ActivityLog::query()->with('causer:id,first_name,last_name');

          if (! empty($filters['q'])) {
               $search = $filters['q'];

               $query->where(function ($q) use ($search) {
                    $q->where('description', 'like', "%{$search}%")
                      ->orWhere('subject_type', 'like', "%{$search}%")
                      ->orWhereHas('causer', fn ($c) => $c->where('first_name', 'like', "%{$search}%")
                                                            ->orWhere('last_name', 'like', "%{$search}%"));
               });
          }

          if (! empty($filters['event']) && $filters['event'] !== 'all') {
               $query->where('description', $filters['event']);
          }

          if (! empty($filters['subject_type']) && $filters['subject_type'] !== 'all') {
               $query->where('subject_type', 'App\\Models\\' . $filters['subject_type']);
          }

          if (! empty($filters['causer_id'])) {
               $query->where('causer_id', $filters['causer_id']);
          }

          match ($filters['date_range'] ?? 'all') {
               'today' => $query->whereDate('created_at', now()->toDateString()),
               '7d'    => $query->where('created_at', '>=', now()->subDays(7)),
               '30d'   => $query->where('created_at', '>=', now()->subDays(30)),
               default => null,
          };

          $query->latest('created_at')->orderByDesc('id');

          $logs = $query
               ->paginate(self::LOGS_PER_PAGE)
               ->withQueryString()
               ->through(fn (ActivityLog $log) => $this->transform_activity_log($log));

          return [
               'logs'    => $logs,
               'filters' => [
                    'events'       => $this->activity_event_options(),
                    'subjectTypes' => $this->activity_subject_type_options(),
                    'causers'      => $this->activity_causer_options(),
               ],
               'stats'   => $this->activity_stats(),
          ];
     }

     private function transform_activity_log(ActivityLog $log): array {

          return [
                    'id'           => $log->id,
                    'event'        => $log->description,
                    'message'      => $log->formatted_message,
                    'changes'      => $log->formatted_changes,
                    'subject_type' => $log->subject_type ? class_basename($log->subject_type) : null,
                    'causer_id'    => $log->causer_id,
                    'causer_name'  => $log->causer?->fullName ?? 'System',
                    'created_at'   => optional($log->created_at)->toIso8601String(),
               ];
     }

     private function activity_event_options(): array {

          return [
                    ['value' => 'created',        'label' => 'Created'],
                    ['value' => 'updated',        'label' => 'Updated'],
                    ['value' => 'deleted',        'label' => 'Removed'],
                    ['value' => 'status_changed', 'label' => 'Status Changed'],
               ];
     }

     private function activity_subject_type_options(): array {

          return ActivityLog::query()
                             ->whereNotNull('subject_type')
                             ->distinct()
                             ->pluck('subject_type')
                             ->map(fn ($type) => class_basename($type))
                             ->unique()
                             ->sort()
                             ->values()
                             ->map(fn ($short) => [
                                  'value' => $short,
                                  'label' => Str::of($short)->snake(' ')->title()->toString(),
                             ])
                             ->all();
     }
     
     private function activity_causer_options(): array {

          $causerIds = ActivityLog::query()->whereNotNull('causer_id')->distinct()->pluck('causer_id');

          return User::query()
                     ->whereIn('id', $causerIds)
                     ->orderBy('first_name')
                     ->get(['id', 'first_name', 'last_name'])
                     ->map(fn (User $user) => ['id' => $user->id, 'name' => $user->fullName])
                     ->values()
                     ->all();
     }

     private function activity_stats(): array {

          $today = now()->toDateString();

          return [
                    'total'   => ActivityLog::query()->count(),
                    'today'   => ActivityLog::query()->whereDate('created_at', $today)->count(),
                    'created' => ActivityLog::query()->where('description', 'created')->count(),
                    'deleted' => ActivityLog::query()->where('description', 'deleted')->count(),
               ];
     }

     protected function send_account_setup_email(User $user): void {

          try {

               $token = Password::createToken($user);

               Mail::to($user->email)->send(new AccountSetupMail($user, $token));

          } catch (\Exception $e) {

               Log::warning("User {$user->id} ({$user->email}) was created but the setup email failed to send: {$e->getMessage()}");
          }
    }

    
     
}