<?php

namespace App\Http\Requests\UserManagement;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class UserBulkDestroyRequest extends FormRequest {

    public function authorize(): bool {

        $ids = $this->input('ids', []);

        if (! is_array($ids) || empty($ids)) {
            return true;
        }

        $targets = User::whereIn('id', $ids)->get();

        foreach ($targets as $target) {
            if (! $this->user()?->can('delete', $target)) {
                return false;
            }
        }

        return true;
    }

    public function rules(): array {
        
        return [
            'ids'   => [
                            'required', 
                            'array', 
                            'min:1',
                       ],
            'ids.*' => ['integer', 'exists:users,id'],
        ];
    }
}