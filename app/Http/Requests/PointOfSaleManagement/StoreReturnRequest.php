<?php

namespace App\Http\Requests\PointOfSaleManagement;

use App\Models\SalesReturn;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReturnRequest extends FormRequest
{
    public function authorize(): bool { 

        return $this->user()?->can('create', SalesReturn::class) ?? false;
    }

    public function rules(): array {

        return [
            'sale_id'              => ['required', 'uuid', 'exists:sales,id'],
            'refund_method'        => ['required', Rule::in(['cash', 'store_credit', 'exchange'])],
            'notes'                => ['nullable', 'string', 'max:1000'],

            'items'                => ['required', 'array', 'min:1'],
            'items.*.sale_item_id' => ['required', 'uuid', 'exists:sale_items,id'],
            'items.*.quantity'     => ['required', 'integer', 'min:1'],
            'items.*.reason'       => ['required', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'items.required'       => 'Select at least one item to return.',
            'items.min'            => 'Select at least one item to return.',
            'items.*.quantity.min' => 'Quantity must be at least 1.',
        ];
    }
}