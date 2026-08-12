<?php

namespace App\Http\Requests\InventoryManagement;

use App\Models\Category;
use Illuminate\Foundation\Http\FormRequest;

class StoreCategoryRequest extends FormRequest
{
    public function authorize(): bool {

        return $this->user()?->can('create', Category::class) ?? false;
    }

    public function rules(): array {

        return [
                    'parent_id'  => ['nullable', 'uuid', 'exists:categories,id'],
                    'name'       => ['required', 'string', 'max:255'],
                    'sort_order' => ['nullable', 'integer', 'min:0'],
                    'is_active'  => ['nullable', 'boolean'],
                ];
    }
}