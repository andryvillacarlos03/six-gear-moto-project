<?php

namespace App\Http\Requests\ProcurementAndSupplierManagement;

use App\Models\PartVariant;
use App\Models\PurchaseOrder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StorePurchaseOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', PurchaseOrder::class) ?? false;
    }

    public function rules(): array {

        return [
                    'supplier_id'              => ['required', 'uuid', 'exists:suppliers,id'],
                    'expected_date'            => ['nullable', 'date', 'after_or_equal:today'],
                    'notes'                    => ['nullable', 'string', 'max:2000'],
                    'place_order'              => ['required', 'boolean'],

                    'items'                    => ['required', 'array', 'min:1'],
                    'items.*.variant_id'       => ['required', 'uuid', 'distinct', 'exists:part_variants,id'],
                    'items.*.quantity_ordered' => ['required', 'integer', 'min:1'],
                    'items.*.unit_cost'        => ['required', 'numeric', 'min:0'],
              ];
    }

    public function messages(): array {

        return [
                    'items.required'               => 'Add at least one line item to this purchase order.',
                    'items.min'                    => 'Add at least one line item to this purchase order.',
                    'items.*.variant_id.distinct'  => 'Each part can only appear once per purchase order.',
                    'items.*.quantity_ordered.min' => 'Quantity ordered must be at least 1.',
                    'expected_date.after_or_equal' => 'Expected date can\'t be in the past.',
               ];
    }


    public function withValidator(Validator $validator): void {

        $validator->after(function (Validator $validator) {
            $supplierId = $this->input('supplier_id');
            $items = $this->input('items', []);

            if (! $supplierId || empty($items)) {
                return;
            }

            $variantIds = collect($items)->pluck('variant_id')->filter()->all();

            $mismatchedCount = PartVariant::query()
                                            ->whereIn('id', $variantIds)
                                            ->whereHas('part', fn ($query) => $query->where('supplier_id', '!=', $supplierId))
                                            ->count();

            if ($mismatchedCount > 0) {
                $validator->errors()->add(
                    'items',
                    'One or more selected parts are not supplied by the chosen supplier.'
                );
            }
        });
    }
}