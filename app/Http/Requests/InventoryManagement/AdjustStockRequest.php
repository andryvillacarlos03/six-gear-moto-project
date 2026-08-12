<?php

namespace App\Http\Requests\InventoryManagement;

use App\Models\StockAdjustment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdjustStockRequest extends FormRequest
{
    public function authorize(): bool {

        return $this->user()?->can('create', StockAdjustment::class) ?? false;
    }

    public function rules(): array {

        return [
            'quantity_change' => ['required', 'integer', 'not_in:0'],
            'reason'          => ['required', 'string', Rule::in([
                                                            StockAdjustment::REASON_MANUAL_COUNT,
                                                            StockAdjustment::REASON_RETURN,
                                                            StockAdjustment::REASON_DAMAGE,
                                                        ])],
            'notes'          => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array {
        
        return [
            'quantity_change.not_in' => 'The quantity change can\'t be zero.',
            'reason.in' => 'Pick a valid reason for this stock movement.',
        ];
    }
}