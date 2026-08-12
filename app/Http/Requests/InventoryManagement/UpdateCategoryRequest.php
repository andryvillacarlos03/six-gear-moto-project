<?php

namespace App\Http\Requests\InventoryManagement;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCategoryRequest extends FormRequest
{
    public function authorize(): bool {

        return $this->user()?->can('update', $this->route('category')) ?? false;
    }

    public function rules(): array {

        return [
            'parent_id'  => [
                                'nullable',
                                'uuid',
                                'exists:categories,id',
                                Rule::notIn([$this->route('category')?->id]),
                            ],
            'name'       => ['required', 'string', 'max:255'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active'  => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array {
        
        return [
            'parent_id.not_in' => 'A category cannot be its own parent.',
        ];
    }
}