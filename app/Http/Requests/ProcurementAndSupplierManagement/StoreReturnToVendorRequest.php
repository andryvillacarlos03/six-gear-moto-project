<?php

namespace App\Http\Requests\ProcurementAndSupplierManagement;

use App\Models\PartVariant;
use App\Models\ReturnToVendor;
use App\Models\ReturnToVendorItem;
use Illuminate\Contracts\Validation\Validator as ValidatorContract;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReturnToVendorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', ReturnToVendor::class) ?? false;
    }

    public function rules(): array {

        return [
            'items'                   => ['required', 'array', 'min:1'],
            'items.*.part_variant_id' => ['required', 'uuid', 'exists:part_variants,id'],
            'items.*.quantity'        => ['required', 'integer', 'min:1'],
            'items.*.reason'          => [
                                            'required',
                                            'string',
                                            Rule::in([
                                                ReturnToVendorItem::REASON_DEFECTIVE,
                                                ReturnToVendorItem::REASON_WRONG_ITEM,
                                                ReturnToVendorItem::REASON_DAMAGED_IN_TRANSIT,
                                                ReturnToVendorItem::REASON_EXCESS_STOCK,
                                            ]),
                                        ],
            'notes'                   => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function withValidator(ValidatorContract $validator): void {
        
        $validator->after(function (ValidatorContract $validator) {
            $items = collect($this->input('items', []));

            if ($items->isEmpty()) {
                return;
            }

            $variants = PartVariant::query()
                                    ->with('stock')
                                    ->whereIn('id', $items->pluck('part_variant_id')->filter())
                                    ->get()
                                    ->keyBy('id');

            foreach ($items as $index => $item) {
                $variant = $variants->get($item['part_variant_id'] ?? null);

                if (! $variant) {
                    continue;
                }

                $available = $variant->stock?->quantity ?? 0;
                $requested = (int) ($item['quantity'] ?? 0);

                if ($requested > $available) {
                    $validator->errors()->add(
                        "items.{$index}.quantity",
                        "Only {$available} unit(s) of {$variant->sku} are on hand."
                    );
                }
            }
        });
    }
}