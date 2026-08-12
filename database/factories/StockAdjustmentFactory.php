<?php

namespace Database\Factories;

use App\Models\Stock;
use App\Models\StockAdjustment;
use Illuminate\Database\Eloquent\Factories\Factory;

class StockAdjustmentFactory extends Factory
{
    protected $model = StockAdjustment::class;

    public function definition(): array
    {
        $reason = $this->faker->randomElement([
            StockAdjustment::REASON_PURCHASE_RECEIPT,
            StockAdjustment::REASON_POS_SALE,
            StockAdjustment::REASON_MANUAL_COUNT,
            StockAdjustment::REASON_RETURN,
            StockAdjustment::REASON_DAMAGE,
        ]);

        // Sales/damage reduce stock; receipts/returns add to it.
        $isIncrease = in_array($reason, [StockAdjustment::REASON_PURCHASE_RECEIPT, StockAdjustment::REASON_RETURN]);
        $quantityChange = $isIncrease
            ? $this->faker->numberBetween(5, 50)
            : -$this->faker->numberBetween(1, 10);

        return [
            'stock_id' => Stock::factory(),
            'user_id' => null,
            'quantity_change' => $quantityChange,
            'quantity_after' => max(0, $this->faker->numberBetween(0, 60)),
            'reason' => $reason,
            'notes' => $this->faker->optional()->sentence(),
        ];
    }

    /**
     * Preferred way to get a factory-made adjustment that keeps the
     * balance consistent — routes through StockAdjustment::apply()
     * against a real Stock row instead of faking quantity_after.
     */
    public function forStock(Stock $stock, int $quantityChange, string $reason): static
    {
        return $this->state(fn () => [
            'stock_id' => $stock->id,
            'quantity_change' => $quantityChange,
            'quantity_after' => $stock->quantity + $quantityChange,
            'reason' => $reason,
        ]);
    }
}