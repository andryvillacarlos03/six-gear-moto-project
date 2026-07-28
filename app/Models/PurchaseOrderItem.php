<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PurchaseOrderItem extends Model {
    protected $fillable = [
        'purchase_order_id', 'part_id', 'quantity_ordered', 'quantity_received', 'unit_cost',
    ];

    protected function casts(): array
    {
        return [
            'quantity_ordered' => 'integer',
            'quantity_received' => 'integer',
            'unit_cost' => 'float',
        ];
    }

    protected function totalReceivedCost(): Attribute {
        return Attribute::make(
            get: fn (): float => round($this->quantity_received * $this->unit_cost, 2)
        );
    }

    public function purchaseOrder(): BelongsTo { return $this->belongsTo(PurchaseOrder::class);}

    public function part(): BelongsTo {return $this->belongsTo(Part::class);}
}