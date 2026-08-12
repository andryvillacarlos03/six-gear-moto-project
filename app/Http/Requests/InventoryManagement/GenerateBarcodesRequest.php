<?php

namespace App\Http\Requests\InventoryManagement;

use App\Models\PartVariant;
use Illuminate\Foundation\Http\FormRequest;

class GenerateBarcodesRequest extends FormRequest
{
    public function authorize(): bool {

        return $this->user()?->can('update', PartVariant::class) ?? false;
    }

    public function rules(): array {

        return [
            'variant_ids'   => ['required', 'array', 'min:1'],
            'variant_ids.*' => ['required', 'uuid', 'exists:part_variants,id'],
        ];
    }
}