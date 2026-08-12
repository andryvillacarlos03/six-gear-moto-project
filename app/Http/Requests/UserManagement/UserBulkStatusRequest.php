<?php

namespace App\Http\Requests\UserManagement;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class UserBulkStatusRequest extends FormRequest
{
    public function authorize(): bool {

        $ids = $this->input('ids', []);

        if (! is_array($ids) || empty($ids)) {
            // No usable ids yet — defer the "required"/"array" failure
            // to rules() rather than denying here.
            return true;
        }

        $targets = User::whereIn('id', $ids)->get();

        foreach ($targets as $target) {
            if (! $this->user()?->can('update', $target)) {
                return false;
            }
        }

        return true;
    }

    public function rules(): array {
        return [
            'ids' => [
                'required', 
                'array', 
                'min:1',
                function ($attribute, $value, $fail) {
                  
                    $statuses = User::whereIn('id', $value)->pluck('status')->unique();

                    if ($statuses->count() > 1) {
                        $fail('All selected users must currently have the same status (all active or all suspended).');
                    }

                    $targetStatus = $this->input('status');
                    if ($statuses->first() === $targetStatus) {
                        $fail("All selected users are already marked as {$targetStatus}.");
                    }
                }
            ],
            'ids.*'  => ['integer', 'exists:users,id'],
            'status' => ['required', 'string', 'in:active,suspended'],
        ];
    }
}