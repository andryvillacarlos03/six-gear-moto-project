<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalesReturnItem extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'sales_return_id',
        'sale_item_id',
        'part_variant_id',
        'name_snapshot',
        'sku_snapshot',
        'quantity',
        'unit_price',
        'line_total',
        'reason',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'unit_price' => 'decimal:2',
        'line_total' => 'decimal:2',
    ];

    public function salesReturn(): BelongsTo { return $this->belongsTo(SalesReturn::class);}

    public function saleItem(): BelongsTo { return $this->belongsTo(SaleItem::class);}

    public function partVariant(): BelongsTo { return $this->belongsTo(PartVariant::class);}
}