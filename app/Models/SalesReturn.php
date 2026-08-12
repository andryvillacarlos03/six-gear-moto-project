<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A processed return/exchange against a past Sale. Named SalesReturn rather
 * than Return since `return` is a reserved word in PHP and can't be used as
 * a class name. Table is `sales_returns` (Laravel's default pluralization
 * for this class name), separate from ReturnToVendor which covers stock
 * sent back to suppliers, not customer returns.
 */
class SalesReturn extends Model
{
    use HasFactory, HasUuids;

    public const METHOD_CASH = 'cash';
    public const METHOD_STORE_CREDIT = 'store_credit';
    public const METHOD_EXCHANGE = 'exchange';

    public const STATUS_COMPLETED = 'completed';
    public const STATUS_VOIDED = 'voided';

    protected $fillable = [
        'rma_number',
        'sale_id',
        'user_id',
        'refund_method',
        'refund_amount',
        'status',
        'notes',
    ];

    protected $casts = [
        'refund_amount' => 'decimal:2',
    ];

    public function sale(): BelongsTo { return $this->belongsTo(Sale::class);}

    public function user(): BelongsTo { return $this->belongsTo(User::class);}

    public function items(): HasMany { return $this->hasMany(SalesReturnItem::class);}
}