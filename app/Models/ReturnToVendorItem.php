<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReturnToVendorItem extends Model
{
    use HasFactory, HasUuids;

    public const REASON_DEFECTIVE = 'defective';
    public const REASON_WRONG_ITEM = 'wrong_item';
    public const REASON_DAMAGED_IN_TRANSIT = 'damaged_in_transit';
    public const REASON_EXCESS_STOCK = 'excess_stock';

    protected $fillable = [
        'return_to_vendor_id',
        'part_variant_id',
        'quantity_returned',
        'unit_cost',
        'reason',
    ];

    protected $casts = [
                            'quantity_returned' => 'integer',
                            'unit_cost'         => 'decimal:2',
                       ];

    public function returnToVendor(): BelongsTo { return $this->belongsTo(ReturnToVendor::class);}

    public function variant(): BelongsTo { return $this->belongsTo(PartVariant::class, 'part_variant_id');}

    public function getLineTotalAttribute(): float { return round($this->quantity_returned * (float) $this->unit_cost, 2);}
}