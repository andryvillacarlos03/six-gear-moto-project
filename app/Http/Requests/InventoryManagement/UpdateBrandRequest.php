<?php

namespace App\Http\Requests\InventoryManagement;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBrandRequest extends FormRequest
{
    public function authorize(): bool {

        return $this->user()?->can('update', $this->route('brand')) ?? false;
    }

    public function rules(): array {
        
        return [
            'name'      => [
                                'required',
                                'string',
                                'max:255',
                                Rule::unique('brands', 'name')->ignore($this->route('brand')?->id),
                            ],
            'logo'      => ['nullable', 'image', 'max:2048'],
            'is_active' => ['nullable', 'boolean'],
        ];
    }
}