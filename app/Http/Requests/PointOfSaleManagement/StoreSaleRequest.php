<?php

namespace App\Http\Requests\PointOfSaleManagement;

use App\Models\Sale;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSaleRequest extends FormRequest
{
    public function authorize(): bool
    {

        return $this->user()?->can('create', Sale::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'items'                   => ['required', 'array', 'min:1'],
            'items.*.part_variant_id' => ['required', 'uuid', 'exists:part_variants,id'],
            'items.*.quantity'        => ['required', 'integer', 'min:1', 'max:9999'],

            'discount_pct'            => ['nullable', 'numeric', 'min:0', 'max:100'],

            'payment_method'          => ['required', Rule::in([
                                            \App\Models\Sale::PAYMENT_CASH,
                                            \App\Models\Sale::PAYMENT_CARD,
                                            \App\Models\Sale::PAYMENT_GCASH,
                                        ])],

            'amount_tendered'         => ['nullable', 'required_if:payment_method,cash', 'numeric', 'min:0'],
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'Add at least one item to the cart before completing the sale.',
            'items.min' => 'Add at least one item to the cart before completing the sale.',
            'items.*.quantity.min' => 'Quantity must be at least 1.',
            'amount_tendered.required_if' => 'Enter the amount tendered for cash payments.',
        ];
    }
}