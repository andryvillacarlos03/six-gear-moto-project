<?php

namespace Database\Factories;

use App\Models\Part;
use App\Models\PartVariant;
use App\Models\Stock;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class PartVariantFactory extends Factory
{
    protected $model = PartVariant::class;

    public function definition(): array
    {
        $cost = $this->faker->randomFloat(2, 50, 3000);

        return [
            'part_id' => Part::factory(),
            'attribute_label' => $this->faker->optional(0.4)->randomElement([
                'Front', 'Rear', 'Left', 'Right', 'Standard', 'Small', 'Large',
            ]),
            'sku' => Str::upper($this->faker->unique()->bothify('???-####-??')),
            'barcode' => $this->faker->unique()->ean13(),
            'cost_price' => $cost,
            'selling_price' => round($cost * $this->faker->randomFloat(2, 1.2, 1.6), 2),
            'is_active' => true,
        ];
    }

    /** Automatically create a matching Stock row for this variant. */
    public function configure(): static
    {
        return $this->afterCreating(function (PartVariant $variant) {
            if (! $variant->stock) {
                Stock::factory()->for($variant, 'variant')->create();
            }
        });
    }

    public function outOfStock(): static
    {
        return $this->afterCreating(function (PartVariant $variant) {
            $variant->stock?->update(['quantity' => 0]);
        });
    }
}