<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\DB;
use App\Models\User;

class StockAdjustment extends Model
{
    use HasFactory, HasUuids;

    public const REASON_PURCHASE_RECEIPT = 'purchase_receipt';
    public const REASON_POS_SALE = 'pos_sale';
    public const REASON_MANUAL_COUNT = 'manual_count';
    public const REASON_RETURN = 'return';
    public const REASON_DAMAGE = 'damage';

    public const MANUAL_REASONS = [
        self::REASON_MANUAL_COUNT,
        self::REASON_DAMAGE,
        self::REASON_RETURN,
    ];

    protected $fillable = [
        'stock_id',
        'user_id',
        'quantity_change',
        'quantity_after',
        'reason',
        'notes',
    ];

    protected $casts = [
        'quantity_change' => 'integer',
        'quantity_after' => 'integer',
    ];

    public function stock(): BelongsTo {return $this->belongsTo(Stock::class);}

    public function user(): BelongsTo { return $this->belongsTo(User::class);}

    public static function apply(Stock $stock, int $quantityChange, string $reason, ?string $notes = null, ?string $userId = null): self {

        return DB::transaction(function () use ($stock, $quantityChange, $reason, $notes, $userId) {
            $stock->quantity += $quantityChange;
            $stock->save();

            return self::create([
                                    'stock_id'        => $stock->id,
                                    'user_id'         => $userId,
                                    'quantity_change' => $quantityChange,
                                    'quantity_after'  => $stock->quantity,
                                    'reason'          => $reason,
                                    'notes'           => $notes,
                                ]);
            });
    }
}