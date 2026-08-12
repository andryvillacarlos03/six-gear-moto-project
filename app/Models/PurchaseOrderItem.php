<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PurchaseOrderItem extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'purchase_order_id',
        'part_variant_id',
        'quantity_ordered',
        'quantity_received',
        'unit_cost',
    ];

    protected $casts = [
        'quantity_ordered' => 'integer',
        'quantity_received' => 'integer',
        'unit_cost' => 'decimal:2',
    ];

    public function purchaseOrder(): BelongsTo { return $this->belongsTo(PurchaseOrder::class);}

    public function variant(): BelongsTo { return $this->belongsTo(PartVariant::class, 'part_variant_id');}

    public function getLineTotalAttribute(): float { return round($this->quantity_ordered * (float) $this->unit_cost, 2);}

    public function getQuantityPendingAttribute(): int {
        return max(0, $this->quantity_ordered - $this->quantity_received);
    }
}