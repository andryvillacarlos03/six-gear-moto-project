<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ReturnToVendor extends Model
{
    use HasFactory, HasUuids;

    public const STATUS_DRAFT = 'draft';
    public const STATUS_PENDING_APPROVAL = 'pending_approval';
    public const STATUS_SHIPPED = 'shipped';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_REJECTED = 'rejected';

    protected $fillable = [
        'supplier_id',
        'purchase_order_id',
        'rtv_number',
        'status',
        'notes',
        'created_by',
    ];

    protected static function booted(): void {
        static::saving(function (ReturnToVendor $returnToVendor) {
            if (empty($returnToVendor->rtv_number)) {
                $returnToVendor->rtv_number = static::generate_rtv_number();
            }
        });
    }

    protected static function generate_rtv_number(): string {
        $prefix = 'RTV-'.now()->format('Ym').'-';

        $lastNumber = static::query()
            ->where('rtv_number', 'like', "{$prefix}%")
            ->orderByDesc('rtv_number')
            ->value('rtv_number');

        $nextSequence = $lastNumber
            ? ((int) substr($lastNumber, -4)) + 1
            : 1;

        return $prefix.str_pad((string) $nextSequence, 4, '0', STR_PAD_LEFT);
    }

    public function supplier(): BelongsTo { return $this->belongsTo(Supplier::class);}

    public function purchaseOrder(): BelongsTo { return $this->belongsTo(PurchaseOrder::class);}

    public function items(): HasMany { return $this->hasMany(ReturnToVendorItem::class);}

    public function creator(): BelongsTo { return $this->belongsTo(User::class, 'created_by');}

    public function getTotalAmountAttribute(): float {
        return round(
            $this->items->sum(fn (ReturnToVendorItem $item) => $item->quantity_returned * (float) $item->unit_cost),
            2
        );
    }
}