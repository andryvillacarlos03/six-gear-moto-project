<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Part extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'brand_id',
        'category_id',
        'supplier_id',
        'name',
        'base_sku',
        'unit_of_measure',
        'description',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function brand(): BelongsTo { return $this->belongsTo(Brand::class);}

    public function category(): BelongsTo { return $this->belongsTo(Category::class);}

    public function supplier(): BelongsTo { return $this->belongsTo(Supplier::class);}

    public function variants(): HasMany { return $this->hasMany(PartVariant::class);}

    public function compatibilities(): HasMany { return $this->hasMany(Compatibility::class);}

    public function getTotalStockAttribute(): int {
        return $this->variants->sum(fn (PartVariant $variant) => $variant->stock?->quantity ?? 0);
    }
}