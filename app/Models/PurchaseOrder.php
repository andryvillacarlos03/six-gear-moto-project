<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;
use LogicException;

class PurchaseOrder extends Model {
    protected $fillable = [
        'po_number', 'supplier_id', 'user_id', 'status', 'total_amount',
    ];

    protected function casts(): array {
        return [
            'total_amount' => 'float',
        ];
    }

    public function markAsReceived(): void {
        if ($this->status === 'received') {
            throw new LogicException("Purchase Order {$this->po_number} has already been received.");
        }

        DB::transaction(function () {
            foreach ($this->items as $item) {
                if ($item->quantity_received > 0) {
                    $item->part->receiveStock(
                        incomingQuantity: $item->quantity_received,
                        incomingUnitCost: $item->unit_cost
                    );
                }
            }

            $this->update(['status' => 'received']);
        });
    }

    public function scopePending(Builder $query): Builder {
        return $query->whereIn('status', ['draft', 'ordered']);
    }

    public function supplier(): BelongsTo { return $this->belongsTo(Supplier::class); }
    public function creator(): BelongsTo { return $this->belongsTo(User::class, 'user_id'); }
    public function items(): HasMany { return $this->hasMany(PurchaseOrderItem::class); }
}