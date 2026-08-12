<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class PartVariant extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'part_id',
        'attribute_label',
        'sku',
        'barcode',
        'cost_price',
        'selling_price',
        'is_active',
    ];

    protected $casts = [
        'cost_price' => 'decimal:2',
        'selling_price' => 'decimal:2',
        'is_active' => 'boolean',
    ];

    public function part(): BelongsTo { return $this->belongsTo(Part::class);}

    public function stock(): HasOne { return $this->hasOne(Stock::class);}

    public function purchaseOrderItems(): HasMany { return $this->hasMany(PurchaseOrderItem::class);}

    public function returnToVendorItems(): HasMany { return $this->hasMany(ReturnToVendorItem::class, 'part_variant_id');}

    public function getDisplayNameAttribute(): string {
        
        $partName = $this->part?->name ?? '(part removed)';

        return $this->attribute_label
            ? "{$partName} — {$this->attribute_label}"
            : $partName;
    }
}