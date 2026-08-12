<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Stock extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'part_variant_id',
        'quantity',
        'reorder_point',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'reorder_point' => 'integer',
    ];

    public function variant(): BelongsTo { return $this->belongsTo(PartVariant::class, 'part_variant_id');}

    public function adjustments(): HasMany { return $this->hasMany(StockAdjustment::class);}

    public function getIsLowAttribute(): bool { return $this->quantity > 0 && $this->quantity <= $this->reorder_point;}

    public function getIsOutAttribute(): bool { return $this->quantity <= 0;}
}