<?php

namespace App\Http\Requests\InventoryManagement;

use App\Models\Part;
use Illuminate\Foundation\Http\FormRequest;

class StorePartRequest extends FormRequest
{
    public function authorize(): bool {

        return $this->user()?->can('create', Part::class) ?? false;
    }

    public function rules(): array {

        return [
            'name'                            => ['required', 'string', 'max:255'],
            'base_sku'                        => ['required', 'string', 'max:100', 'unique:parts,base_sku'],
            'category_id'                     => ['required', 'uuid', 'exists:categories,id'],
            'brand_id'                        => ['required', 'uuid', 'exists:brands,id'],
            'supplier_id'                     => ['required', 'uuid', 'exists:suppliers,id'],
            'unit_of_measure'                 => ['required', 'string', 'max:50'],
            'description'                     => ['nullable', 'string', 'max:2000'],
            'is_active'                       => ['sometimes', 'boolean'],

            'variants'                        => ['required', 'array', 'min:1'],
            'variants.*.attribute_label'      => ['nullable', 'string', 'max:255'],
            'variants.*.sku'                  => ['required', 'string', 'max:100', 'distinct', 'unique:part_variants,sku'],
            'variants.*.barcode'              => ['nullable', 'string', 'max:100', 'distinct', 'unique:part_variants,barcode'],
            'variants.*.cost_price'           => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'variants.*.selling_price'        => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'variants.*.quantity'             => ['required', 'integer', 'min:0'],
            'variants.*.reorder_point'        => ['required', 'integer', 'min:0'],

            'compatibilities'                 => ['nullable', 'array'],
            'compatibilities.*.vehicle_make'  => ['required_with:compatibilities.*.vehicle_model', 'string', 'max:255'],
            'compatibilities.*.vehicle_model' => ['required_with:compatibilities.*.vehicle_make', 'string', 'max:255'],
            'compatibilities.*.year_range'    => [
                                                    'nullable', 'string', 'max:50', 'regex:/^\d{4}-\d{4}$/',
                                                    function ($attribute, $value, $fail) {
                                                        if (!$value) return;
                                                        [$start, $end] = explode('-', $value);
                                                        if ((int) $end < (int) $start) {
                                                            $fail('The end year must not be earlier than the start year.');
                                                        }
                                                    },
                                                 ],
        ];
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

                    'variants.required'                             => 'Add at least one variant for this part.',
                    'variants.*.sku.required'                       => 'Every variant needs a SKU.',
                    'variants.*.sku.unique'                         => 'This SKU is already used by another variant.',
                    'variants.*.sku.distinct'                       => 'Two variants on this part share the same SKU.',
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