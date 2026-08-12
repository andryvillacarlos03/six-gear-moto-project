<?php

namespace Database\Factories;

use App\Models\Brand;
use Database\Seeders\BrandSeeder;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class BrandFactory extends Factory
{
    protected $model = Brand::class;

    public function definition(): array
    {
        // Pulled from the same curated list used by BrandSeeder so factory-made
        // test data still looks like real motor-parts brands.
        $name = $this->faker->unique()->randomElement(BrandSeeder::MOTOR_BRANDS);

        return [
            'name' => $name,
            'slug' => Str::slug($name),
            'logo_path' => null,
            'is_active' => true,
        ];
    }

    public function inactive(): static
    {
        return $this->state(fn () => ['is_active' => false]);
    }
}