<?php

namespace Database\Factories;

use App\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;
use Database\Seeders\CategorySeeder;

class CategoryFactory extends Factory
{
    protected $model = Category::class;

    public function definition(): array
    {
        // Category names in this system are predefined (see CategorySeeder) rather
        // than freely invented, so the factory draws from a flat leaf-category list
        // to keep test data realistic. Use ->parent() to attach a specific parent.
        $leafCategories = collect(CategorySeeder::CATEGORY_TREE)
            ->flatMap(fn (array $children) => $children)
            ->all();

        return [
            'parent_id' => null,
            'name' => $name = $this->faker->unique()->randomElement($leafCategories),
            'slug' => Str::slug($name),
            'sort_order' => $this->faker->numberBetween(0, 20),
            'is_active' => true,
        ];
    }

    public function parent(Category|string $parent): static
    {
        return $this->state(fn () => [
            'parent_id' => is_string($parent) ? $parent : $parent->id,
        ]);
    }
}