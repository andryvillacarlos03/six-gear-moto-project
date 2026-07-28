<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;
use InvalidArgumentException;

class Part extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'sku', 'slug', 'part_number', 'name', 'description',
        'category_id', 'brand_id', 'supplier_id',
        'cost_price', 'selling_price', 'stock_quantity', 'reorder_level',
    ];

    protected function casts(): array {
        return [
            'cost_price' => 'float',
            'selling_price' => 'float',
            'stock_quantity' => 'integer',
            'reorder_level' => 'integer',
        ];
    }

    protected static function booted(): void {
        static::creating(function (Part $part) {
            if (empty($part->slug)) {
                $part->slug = Str::slug($part->sku . '-' . $part->name);
            }
        });
    }

    public function receiveStock(int $incomingQuantity, float $incomingUnitCost): void {
        if ($incomingQuantity <= 0) {
            throw new InvalidArgumentException('Incoming quantity must be greater than zero.');
        }

        $currentQty = max(0, $this->stock_quantity); // Prevent negative math corruption
        
        $totalCurrentValue = $currentQty * $this->cost_price;
        $totalIncomingValue = $incomingQuantity * $incomingUnitCost;
        
        $newTotalQuantity = $currentQty + $incomingQuantity;
        $movingAverageCost = ($totalCurrentValue + $totalIncomingValue) / $newTotalQuantity;

        $this->update([
            'stock_quantity' => $newTotalQuantity,
            'cost_price' => round($movingAverageCost, 2),
        ]);
    }

    public function deductStock(int $quantity): void {
        if ($this->stock_quantity < $quantity) {
            throw new \LogicException("Insufficient stock for Part: {$this->name}");
        }
        $this->decrement('stock_quantity', $quantity);
    }

    protected function profitMarginPercentage(): Attribute {
        return Attribute::make(
            get: function (): float {
                if ($this->cost_price <= 0) return 100.0;
                $profit = $this->selling_price - $this->cost_price;
                return round(($profit / $this->cost_price) * 100, 2);
            }
        );
    }

    public function scopeLowStock(Builder $query): Builder {
        return $query->whereColumn('stock_quantity', '<=', 'reorder_level');
    }

    public function scopeSearch(Builder $query, string $term): Builder {
        return $query->where('name', 'LIKE', "%{$term}%")
                     ->orWhere('sku', 'LIKE', "%{$term}%")
                     ->orWhere('part_number', 'LIKE', "%{$term}%");
    }

    public function category(): BelongsTo { return $this->belongsTo(Category::class); }
    public function brand(): BelongsTo { return $this->belongsTo(Brand::class); }
    public function supplier(): BelongsTo { return $this->belongsTo(Supplier::class); }
    public function compatibleMotorcycles(): BelongsToMany { return $this->belongsToMany(MotorcycleModel::class, 'motorcycle_model_part'); }
}