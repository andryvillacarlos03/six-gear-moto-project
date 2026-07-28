<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'name'        => 'Engine',
                'description' => 'Pistons, cylinders, gaskets, valves, and other internal engine components.',
            ],
            [
                'name'        => 'Transmission & Clutch',
                'description' => 'Gears, clutch plates, clutch cables, and drivetrain components.',
            ],
            [
                'name'        => 'Electrical & Ignition',
                'description' => 'CDI units, spark plugs, ignition coils, relays, and wiring harnesses.',
            ],
            [
                'name'        => 'Battery',
                'description' => 'Motorcycle batteries and battery terminals/accessories.',
            ],
            [
                'name'        => 'Lighting',
                'description' => 'Headlights, tail lights, signal lights, and bulbs.',
            ],
            [
                'name'        => 'Braking System',
                'description' => 'Brake pads, brake shoes, brake discs, calipers, and brake fluid.',
            ],
            [
                'name'        => 'Suspension',
                'description' => 'Front forks, rear shocks, bushings, and suspension linkages.',
            ],
            [
                'name'        => 'Wheels & Tires',
                'description' => 'Tires, inner tubes, rims, spokes, and wheel bearings.',
            ],
            [
                'name'        => 'Chains & Sprockets',
                'description' => 'Drive chains, front/rear sprockets, and chain adjusters.',
            ],
            [
                'name'        => 'Exhaust System',
                'description' => 'Mufflers, exhaust pipes, gaskets, and heat shields.',
            ],
            [
                'name'        => 'Fuel System',
                'description' => 'Carburetors, fuel injectors, fuel pumps, and fuel filters.',
            ],
            [
                'name'        => 'Cooling System',
                'description' => 'Radiators, cooling fans, thermostats, and coolant hoses.',
            ],
            [
                'name'        => 'Air Intake & Filters',
                'description' => 'Air filters, oil filters, and intake ducting.',
            ],
            [
                'name'        => 'Body & Frame',
                'description' => 'Fairings, fenders, side covers, frame parts, and body panels.',
            ],
            [
                'name'        => 'Mirrors & Handlebars',
                'description' => 'Side mirrors, handlebar grips, levers, and handlebar risers.',
            ],
            [
                'name'        => 'Seats & Upholstery',
                'description' => 'Seat covers, seat foam, and seat mounting hardware.',
            ],
            [
                'name'        => 'Bearings & Seals',
                'description' => 'Wheel bearings, engine bearings, oil seals, and O-rings.',
            ],
            [
                'name'        => 'Fasteners & Hardware',
                'description' => 'Bolts, nuts, screws, clips, and general mounting hardware.',
            ],
            [
                'name'        => 'Consumables & Fluids',
                'description' => 'Engine oil, brake fluid, grease, cleaning agents, and lubricants.',
            ],
            [
                'name'        => 'Tools & Accessories',
                'description' => 'Hand tools, tool kits, and general workshop accessories.',
            ],
            [
                'name'        => 'Safety Gear',
                'description' => 'Helmets, gloves, and other rider protective equipment.',
            ],
            [
                'name'        => 'Aftermarket & Performance',
                'description' => 'Performance upgrades, racing parts, and aftermarket accessories.',
            ],
        ];

        foreach ($categories as $category) {
            Category::firstOrCreate(
                ['name' => $category['name']],
                ['description' => $category['description']]
            );
        }
    }
}