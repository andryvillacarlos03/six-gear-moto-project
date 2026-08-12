<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SaleItem extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'sale_id',
        'part_variant_id',
        'name_snapshot',
        'sku_snapshot',
        'unit_price',
        'quantity',
        'line_total',
    ];

    protected $casts = [
        'unit_price' => 'decimal:2',
        'quantity' => 'integer',
        'line_total' => 'decimal:2',
    ];

    public function sale(): BelongsTo { return $this->belongsTo(Sale::class);}

    public function partVariant(): BelongsTo { return $this->belongsTo(PartVariant::class);}

    public function returnItems(): HasMany { return $this->hasMany(SalesReturnItem::class);}
}