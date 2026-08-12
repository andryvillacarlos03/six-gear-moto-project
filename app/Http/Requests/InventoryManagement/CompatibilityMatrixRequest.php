<?php

namespace App\Http\Requests\InventoryManagement;

use App\Models\Compatibility;
use Illuminate\Foundation\Http\FormRequest;

class CompatibilityMatrixRequest extends FormRequest
{
    public function authorize(): bool {

        return $this->user()?->can('viewAny', Compatibility::class) ?? false;
    }

    public function rules(): array {

        return [

                    'category_id'   => ['nullable', 'uuid', 'exists:categories,id'],
                    'brand_id'      => ['nullable', 'uuid', 'exists:brands,id'],
                    'vehicle_make'  => ['nullable', 'string', 'max:255', 'required_with:vehicle_model'],
                    'vehicle_model' => ['nullable', 'string', 'max:255', 'required_with:vehicle_make'],
               ];
    }

    public function messages(): array {

        return [
                    'category_id.exists'          => 'The selected category no longer exists.',
                    'brand_id.exists'             => 'The selected brand no longer exists.',
                    'vehicle_make.required_with'  => 'Select a vehicle make.',
                    'vehicle_model.required_with' => 'Select a vehicle model.',
               ];
    }
}