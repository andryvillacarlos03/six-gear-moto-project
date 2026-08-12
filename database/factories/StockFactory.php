<?php

namespace Database\Factories;

use App\Models\PartVariant;
use App\Models\Stock;
use Illuminate\Database\Eloquent\Factories\Factory;

class StockFactory extends Factory
{
    protected $model = Stock::class;

    public function definition(): array
    {
        return [
            'part_variant_id' => PartVariant::factory(),
            'quantity' => $this->faker->numberBetween(0, 60),
            'reorder_point' => $this->faker->numberBetween(5, 15),
        ];
    }

    public function low(): static
    {
        return $this->state(function (array $attributes) {
            $reorderPoint = $attributes['reorder_point'] ?? 10;
            return ['quantity' => $this->faker->numberBetween(1, $reorderPoint)];
        });
    }

    public function out(): static
    {
        return $this->state(fn () => ['quantity' => 0]);
    }
}