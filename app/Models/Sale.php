<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sale extends Model
{
    use HasFactory, HasUuids;

    public const PAYMENT_CASH = 'cash';
    public const PAYMENT_CARD = 'card';
    public const PAYMENT_GCASH = 'gcash';

    public const STATUS_COMPLETED = 'completed';
    public const STATUS_VOIDED = 'voided';

    protected $fillable = [
        'or_number',
        'user_id',
        'subtotal',
        'discount_pct',
        'discount_amount',
        'tax_amount',
        'total',
        'payment_method',
        'amount_tendered',
        'change_amount',
        'status',
    ];

    protected $casts = [
                            'subtotal'        => 'decimal:2',
                            'discount_pct'    => 'decimal:2',
                            'discount_amount' => 'decimal:2',
                            'tax_amount'      => 'decimal:2',
                            'total'           => 'decimal:2',
                            'amount_tendered' => 'decimal:2',
                            'change_amount'   => 'decimal:2',
                        ];

    public function user(): BelongsTo { return $this->belongsTo(User::class);}

    public function items(): HasMany { return $this->hasMany(SaleItem::class);}

    public function salesReturns(): HasMany { return $this->hasMany(SalesReturn::class);}
}