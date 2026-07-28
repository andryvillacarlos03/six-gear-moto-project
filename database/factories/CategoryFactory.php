<?php

namespace Database\Factories;

use App\Models\Category;
use Illuminate\Database\Eloquent\Factories\Factory;

class CategoryFactory extends Factory {
    
    protected $model = Category::class;

    public function definition(): array
    {
        return [
            'name'        => ucwords($this->faker->unique()->words(2, true)),
            'description' => $this->faker->optional(0.8)->sentence(10),
        ];
    }
}