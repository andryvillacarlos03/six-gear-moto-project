<?php

namespace Database\Factories;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Part;
use App\Models\Supplier;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class PartFactory extends Factory
{
    protected $model = Part::class;

    public function definition(): array
    {
        $category = Category::query()->whereNotNull('parent_id')->inRandomOrder()->first()
            ?? Category::factory();

        $categoryName = $category instanceof Category ? $category->name : 'Part';
        $prefix = Str::upper(Str::substr(preg_replace('/[^A-Za-z]/', '', $categoryName), 0, 3));

        return [
            'brand_id' => Brand::query()->inRandomOrder()->value('id') ?? Brand::factory(),
            'category_id' => $category,
            'supplier_id' => Supplier::query()->inRandomOrder()->value('id') ?? Supplier::factory(),
            'name' => $categoryName . ' - ' . $this->faker->words(2, true),
            'base_sku' => $prefix . '-' . $this->faker->unique()->numerify('####'),
            'unit_of_measure' => $this->faker->randomElement(['piece', 'set', 'kit', 'liter', 'pair']),
            'description' => $this->faker->optional()->sentence(),
            'is_active' => true,
        ];
    }

    /** Create the part along with one or more variants (and their stock rows). */
    public function withVariants(int $count = 1): static
    {
        return $this->afterCreating(function (Part $part) use ($count) {
            \App\Models\PartVariant::factory()
                ->count($count)
                ->for($part)
                ->create();
        });
    }

    public function inactive(): static
    {
        return $this->state(fn () => ['is_active' => false]);
    }
}