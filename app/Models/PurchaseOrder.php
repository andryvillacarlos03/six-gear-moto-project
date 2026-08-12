<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PurchaseOrder extends Model
{
    use HasFactory, HasUuids;

    public const STATUS_DRAFT = 'draft';
    public const STATUS_ORDERED = 'ordered';
    public const STATUS_PARTIALLY_RECEIVED = 'partially_received';
    public const STATUS_RECEIVED = 'received';
    public const STATUS_CANCELLED = 'cancelled';

    protected $fillable = [
        'supplier_id',
        'po_number',
        'status',
        'order_date',
        'expected_date',
        'notes',
        'created_by',
    ];

    protected $casts = [
        'order_date' => 'date',
        'expected_date' => 'date',
    ];

    protected static function booted(): void {

        static::saving(function (PurchaseOrder $purchaseOrder) {
            if (empty($purchaseOrder->po_number)) {
                $purchaseOrder->po_number = static::generate_po_number();
            }
        });
    }

  
    protected static function generate_po_number(): string {

        $prefix = 'PO-'.now()->format('Ym').'-';

        $lastNumber = static::query()
                            ->where('po_number', 'like', "{$prefix}%")
                            ->orderByDesc('po_number')
                            ->value('po_number');

        $nextSequence = $lastNumber
            ? ((int) substr($lastNumber, -4)) + 1
            : 1;

        return $prefix.str_pad((string) $nextSequence, 4, '0', STR_PAD_LEFT);
    }

    public function supplier(): BelongsTo { return $this->belongsTo(Supplier::class);}

    public function items(): HasMany { return $this->hasMany(PurchaseOrderItem::class);}

    public function returnsToVendor(): HasMany { return $this->hasMany(ReturnToVendor::class);}

    public function creator(): BelongsTo { return $this->belongsTo(User::class, 'created_by');}

    public function getTotalAmountAttribute(): float {
        return round(
            $this->items->sum(fn (PurchaseOrderItem $item) => $item->quantity_ordered * (float) $item->unit_cost),
            2
        );
    }

    public function getIsFullyReceivedAttribute(): bool {
        return $this->items->isNotEmpty()
            && $this->items->every(fn (PurchaseOrderItem $item) => $item->quantity_received >= $item->quantity_ordered);
    }
}