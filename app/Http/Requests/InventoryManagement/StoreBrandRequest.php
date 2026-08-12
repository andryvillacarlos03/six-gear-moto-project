<?php

namespace App\Http\Requests\InventoryManagement;

use App\Models\Brand;
use Illuminate\Foundation\Http\FormRequest;

class StoreBrandRequest extends FormRequest
{
    public function authorize(): bool {

        return $this->user()?->can('create', Brand::class) ?? false;
    }

    public function rules(): array {
        
        return [
                    'name'      => ['required', 'string', 'max:255', 'unique:brands,name'],
                    'logo'      => ['nullable', 'image', 'max:2048'],
                    'is_active' => ['nullable', 'boolean'],
               ];
    }
}