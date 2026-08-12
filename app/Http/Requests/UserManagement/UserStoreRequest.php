<?php

namespace App\Http\Requests\UserManagement;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class UserStoreRequest extends FormRequest
{
    public function authorize(): bool {
        return $this->user()?->can('create', User::class) ?? false;
    }

    public function rules(): array {

        return [
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'role'  => ['required', 'integer', 'exists:roles,id'],
        ];
    }

    public function messages(): array {
        
        return [
            'email.unique' => 'A user with this email already exists.',
            'role.exists'  => 'The selected role is invalid.',
        ];
    }
}