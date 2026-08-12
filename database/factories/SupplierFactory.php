<?php

namespace Database\Factories;

use App\Models\Supplier;
use Illuminate\Database\Eloquent\Factories\Factory;

class SupplierFactory extends Factory
{
    protected $model = Supplier::class;

    public function definition(): array
    {
        $suffix = $this->faker->randomElement([
            'Motor Parts Trading', 'Auto Supply Corp.', 'Cycle Parts Distributors',
            'Motoworks Trading', 'Parts & Accessories Inc.', 'Moto Supply Hub',
        ]);

        return [
            'name' => $this->faker->unique()->city() . ' ' . $suffix,
            'contact_person' => $this->faker->name(),
            'phone' => '09' . $this->faker->numerify('#########'),
            'email' => $this->faker->unique()->companyEmail(),
            'address' => $this->faker->address(),
            'is_active' => true,
        ];
    }

    public function inactive(): static
    {
        return $this->state(fn () => ['is_active' => false]);
    }
}