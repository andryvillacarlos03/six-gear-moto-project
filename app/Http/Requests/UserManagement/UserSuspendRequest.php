<?php

namespace App\Http\Requests\UserManagement;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Override;

class UserSuspendRequest extends FormRequest
{
    
    public function authorize(): bool {
        return $this->user()?->can('update', $this->route('user')) ?? false;
    }

    public function rules(): array {
        
        return [
            'status' => ['required', 'string', 'in:active,suspended'],
        ];
    }
}