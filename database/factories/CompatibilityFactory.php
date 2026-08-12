<?php

namespace Database\Factories;

use App\Models\Compatibility;
use App\Models\Part;
use Illuminate\Database\Eloquent\Factories\Factory;

class CompatibilityFactory extends Factory
{
    protected $model = Compatibility::class;

    /** make => plausible models, so fitment data stays believable. */
    private const VEHICLES = [
        'Honda' => ['Click 125i', 'Beat', 'TMX 155', 'XRM 125', 'PCX 160', 'ADV 160'],
        'Yamaha' => ['Mio i125', 'Aerox 155', 'Sniper 155', 'NMAX', 'Mio Sporty'],
        'Suzuki' => ['Raider 150', 'Skydrive', 'Smash 115'],
        'Kawasaki' => ['Barako', 'Rouser NS160'],
        'Kymco' => ['Like 150i', 'Agility 125'],
    ];

    public function definition(): array
    {
        $make = $this->faker->randomElement(array_keys(self::VEHICLES));
        $startYear = $this->faker->numberBetween(2015, 2022);

        return [
            'part_id' => Part::factory(),
            'vehicle_make' => $make,
            'vehicle_model' => $this->faker->randomElement(self::VEHICLES[$make]),
            'year_range' => $startYear . '-' . ($startYear + $this->faker->numberBetween(2, 5)),
        ];
    }
}