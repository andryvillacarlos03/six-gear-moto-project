<?php

namespace App\Http\Requests\UserManagement;

use Illuminate\Foundation\Http\FormRequest;

class UserUpdateRoleRequest extends FormRequest {

    public function authorize(): bool {

        // Deliberately NOT $this->user()?->can('update', $this->route('user')):
        // UserPolicy::update() allows a user to update their own record
        // ($user->id === $model->id), which is fine for profile fields
        // but would let anyone reassign their OWN role — a privilege
        // escalation path if left unrestricted. Role assignment is
        // checked against manage_users directly instead, with no
        // self-service bypass.
        return $this->user()?->hasPermissionTo('manage_users') ?? false;
    }

    public function rules(): array {
        return [
            'role' => ['required', 'integer', 'exists:roles,id'],
        ];
    }

    public function messages(): array {
        return [
            'role.required' => 'Please select a role.',
            'role.exists'   => 'The selected role no longer exists.',
        ];
    }
}