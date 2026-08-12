<?php

namespace App\Http\Requests\ProcurementAndSupplierManagement;

use App\Models\PurchaseOrder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreGoodsReceiptRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('receive', $this->route('purchase_order')) ?? false;
    }

    public function rules(): array
    {
        return [
            'items'                          => ['required', 'array', 'min:1'],
            'items.*.purchase_order_item_id' => ['required', 'uuid', 'distinct'],
            'items.*.quantity_received_now'  => ['required', 'integer', 'min:0'],
            'notes'                          => ['nullable', 'string', 'max:2000'],
            ];
    }


    public function withValidator(Validator $validator): void {
        $validator->after(function (Validator $validator) {
            /** @var PurchaseOrder $purchaseOrder */
            $purchaseOrder = $this->route('purchase_order');

            if (! $purchaseOrder) {
                return;
            }

            $purchaseOrder->loadMissing('items');
            $itemsById = $purchaseOrder->items->keyBy('id');

            foreach ($this->input('items', []) as $index => $row) {
                $itemId = $row['purchase_order_item_id'] ?? null;
                $qtyNow = $row['quantity_received_now'] ?? null;

                /** @var \App\Models\PurchaseOrderItem|null $item */
                $item = $itemId ? $itemsById->get($itemId) : null;

                if (! $item) {
                    $validator->errors()->add(
                        "items.{$index}.purchase_order_item_id",
                        'This item does not belong to the selected purchase order.'
                    );

                    continue;
                }

                $remaining = $item->quantity_ordered - $item->quantity_received;

                if (is_numeric($qtyNow) && $qtyNow > $remaining) {
                    $validator->errors()->add(
                        "items.{$index}.quantity_received_now",
                        "Cannot receive more than the {$remaining} unit(s) still remaining for this item."
                    );
                }
            }
        });
    }
}