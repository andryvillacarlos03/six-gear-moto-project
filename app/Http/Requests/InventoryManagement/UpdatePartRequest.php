<?php

namespace App\Http\Requests\InventoryManagement;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePartRequest extends FormRequest
{
    public function authorize(): bool {

        return $this->user()?->can('update', $this->route('part')) ?? false;
    }

    public function rules(): array {

        $partId = $this->route('part')?->id;
        $variants = $this->input('variants', []);

        $rules = [
                    'name'                            => ['required', 'string', 'max:255'],
                    'base_sku'                        => ['required', 'string', 'max:100', Rule::unique('parts', 'base_sku')->ignore($partId)],
                    'category_id'                     => ['required', 'uuid', 'exists:categories,id'],
                    'brand_id'                        => ['required', 'uuid', 'exists:brands,id'],
                    'supplier_id'                     => ['required', 'uuid', 'exists:suppliers,id'],
                    'unit_of_measure'                 => ['required', 'string', 'max:50'],
                    'description'                     => ['nullable', 'string', 'max:2000'],
                    'is_active'                       => ['sometimes', 'boolean'],

                    'variants'                        => ['required', 'array', 'min:1'],

                    'compatibilities'                 => ['nullable', 'array'],
                    'compatibilities.*.vehicle_make'  => ['required_with:compatibilities.*.vehicle_model', 'string', 'max:255'],
                    'compatibilities.*.vehicle_model' => ['required_with:compatibilities.*.vehicle_make', 'string', 'max:255'],
                    'compatibilities.*.year_range'    => ['nullable', 'string', 'max:50', 'regex:/^\d{4}-\d{4}$/'],
                ];

        foreach (array_keys($variants) as $index) {
            $variantId = $variants[$index]['id'] ?? null;

            $rules["variants.$index.id"] = ['nullable', 'uuid', 'exists:part_variants,id'];
            $rules["variants.$index.attribute_label"] = ['nullable', 'string', 'max:255'];
            $rules["variants.$index.sku"] = [
                'required', 'string', 'max:100',
                Rule::unique('part_variants', 'sku')->ignore($variantId),
            ];
            $rules["variants.$index.barcode"] = [
                'nullable', 'string', 'max:100',
                Rule::unique('part_variants', 'barcode')->ignore($variantId),
            ];
            $rules["variants.$index.cost_price"] = ['required', 'numeric', 'min:0', 'max:99999999.99'];
            $rules["variants.$index.selling_price"] = ['required', 'numeric', 'min:0', 'max:99999999.99'];
            $rules["variants.$index.quantity"] = ['required', 'integer', 'min:0'];
            $rules["variants.$index.reorder_point"] = ['required', 'integer', 'min:0'];
        }

        return $rules;
    }

    public function messages(): array {

        return [
                
                'name.required'                                 => 'Part name is required.',
                'base_sku.required'                             => 'Base SKU is required.',
                'base_sku.unique'                               => 'This base SKU is already in use.',
                'category_id.required'                          => 'Select a category for this part.',
                'category_id.exists'                            => 'The selected category no longer exists.',
                'brand_id.required'                             => 'Select a brand for this part.',
                'brand_id.exists'                               => 'The selected brand no longer exists.',
                'supplier_id.required'                          => 'Select a supplier for this part.',
                'supplier_id.exists'                            => 'The selected supplier no longer exists.',
                'unit_of_measure.required'                      => 'Select a unit of measure.',

                'variants.required'                             => 'A part needs at least one variant.',
                'variants.*.sku.required'                       => 'Every variant needs a SKU.',
                'variants.*.sku.unique'                         => 'This SKU is already used by another variant.',
                'variants.*.barcode.unique'                     => 'This barcode is already used by another variant.',

                'variants.*.cost_price.required'                => 'Cost price is required.',
                'variants.*.cost_price.numeric'                 => 'Cost price must be a number.',
                'variants.*.cost_price.min'                     => 'Cost price cannot be negative.',
                'variants.*.cost_price.max'                     => 'Cost price is too large.',

                'variants.*.selling_price.required'             => 'Selling price is required.',
                'variants.*.selling_price.numeric'              => 'Selling price must be a number.',
                'variants.*.selling_price.min'                  => 'Selling price cannot be negative.',
                'variants.*.selling_price.max'                  => 'Selling price is too large.',

                'variants.*.quantity.required'                  => 'Opening quantity is required.',
                'variants.*.quantity.integer'                   => 'Opening quantity must be a whole number.',
                'variants.*.quantity.min'                       => 'Opening quantity cannot be negative.',

                'variants.*.reorder_point.required'             => 'Reorder point is required.',
                'variants.*.reorder_point.integer'              => 'Reorder point must be a whole number.',
                'variants.*.reorder_point.min'                  => 'Reorder point cannot be negative.',

                'compatibilities.*.vehicle_make.required_with'  => 'Select a vehicle make for this fitment.',
                'compatibilities.*.vehicle_model.required_with' => 'Select a vehicle model for this fitment.',
                'compatibilities.*.year_range.regex'            => 'Year range must be in the format YYYY-YYYY, e.g. 2026-2027.',
            ];
    }
}