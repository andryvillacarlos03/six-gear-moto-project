<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class Sale extends Model {

    protected $fillable = [
        'receipt_number', 'user_id', 'subtotal', 'discount', 'total_amount', 'payment_method',
    ];

    protected function casts(): array {

        return [
            'subtotal' => 'float',
            'discount' => 'float',
            'total_amount' => 'float',
        ];
    }

    public function scopeToday(Builder $query): Builder {
        return $query->whereDate('created_at', Carbon::today());
    }

    public function scopeByPayment(Builder $query, string $method): Builder {
        return $query->where('payment_method', $method);
    }
    
    public function cashier(): BelongsTo { return $this->belongsTo(User::class, 'user_id'); }
    public function items(): HasMany { return $this->hasMany(SaleItem::class); }
}