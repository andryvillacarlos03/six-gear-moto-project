<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CategorySeeder extends Seeder
{
    /**
     * Predefined category taxonomy for a motor parts shop.
     * Top-level keys are parent categories; each array value lists its
     * child (leaf) categories. Exposed as a public constant so
     * CategoryFactory can draw realistic leaf names for test data.
     */
    public const CATEGORY_TREE = [
        'Engine' => [
            'Pistons & Rings',
            'Cylinders & Sleeves',
            'Camshafts',
            'Valves & Valve Springs',
            'Gaskets & Seals',
            'Crankshaft & Connecting Rod',
            'Oil Pump',
            'Carburetor & Fuel Injection',
            'Spark Plugs',
            'Clutch Assembly',
            'Timing Chain & Gears',
        ],
        'Brakes' => [
            'Brake Pads',
            'Brake Shoes',
            'Brake Discs / Rotors',
            'Brake Calipers',
            'Brake Master Cylinder',
            'Brake Cables',
            'Brake Fluid',
            'Brake Levers',
        ],
        'Electrical' => [
            'CDI Unit',
            'Ignition Coil',
            'Stator / Magneto',
            'Voltage Regulator / Rectifier',
            'Battery',
            'Wiring Harness',
            'Starter Motor',
            'Relays & Switches',
            'Sensors',
            'Spark Plug Caps',
        ],
        'Drivetrain' => [
            'Chain & Sprockets',
            'Transmission / Gearbox',
            'CVT Belt & Pulley',
            'Drive Belt',
            'Final Drive',
            'Clutch Cable',
        ],
        'Body' => [
            'Fairings',
            'Fenders',
            'Seat',
            'Fuel Tank',
            'Side Mirrors',
            'Handlebar',
            'Footpegs',
            'Windshield',
            'Body Panels & Covers',
        ],
        'Suspension' => [
            'Front Fork',
            'Rear Shock Absorber',
            'Swing Arm',
            'Bushings & Bearings',
            'Fork Seals',
        ],
        'Fuel System' => [
            'Fuel Pump',
            'Fuel Filter',
            'Fuel Tank Cap',
            'Fuel Lines & Hoses',
            'Carburetor Parts',
            'Fuel Injector',
        ],
        'Cooling System' => [
            'Radiator',
            'Radiator Fan',
            'Water Pump',
            'Thermostat',
            'Coolant Hoses',
        ],
        'Exhaust System' => [
            'Muffler',
            'Exhaust Pipe / Header',
            'Catalytic Converter',
            'Exhaust Gaskets',
        ],
        'Wheels & Tires' => [
            'Tires',
            'Rims / Wheels',
            'Wheel Bearings',
            'Spokes',
            'Inner Tubes',
            'Valve Stems',
        ],
        'Lighting' => [
            'Headlight',
            'Taillight',
            'Turn Signal / Blinker',
            'License Plate Light',
            'Bulbs & LEDs',
        ],
        'Controls & Levers' => [
            'Clutch Lever',
            'Throttle Cable',
            'Kick Starter',
            'Foot Shifter',
            'Grips',
        ],
        'Fasteners & Hardware' => [
            'Bolts & Nuts',
            'Screws',
            'Washers',
            'Circlips & Retaining Rings',
        ],
        'Fluids & Chemicals' => [
            'Engine Oil',
            'Gear Oil',
            'Coolant',
            'Grease',
            'Chain Lubricant',
            'Cleaning Chemicals',
        ],
        'Tools & Accessories' => [
            'Tool Kits',
            'Locks & Alarms',
            'Motorcycle Covers',
            'Phone Mounts',
            'Cargo & Storage',
        ],
    ];

    public function run(): void
    {
        $sortOrder = 0;

        foreach (self::CATEGORY_TREE as $parentName => $children) {
            $parent = Category::updateOrCreate(
                ['slug' => Str::slug($parentName)],
                [
                    'name' => $parentName,
                    'parent_id' => null,
                    'sort_order' => $sortOrder++,
                    'is_active' => true,
                ]
            );

            $childSortOrder = 0;
            foreach ($children as $childName) {
                Category::updateOrCreate(
                    ['slug' => Str::slug($parentName . '-' . $childName)],
                    [
                        'name' => $childName,
                        'parent_id' => $parent->id,
                        'sort_order' => $childSortOrder++,
                        'is_active' => true,
                    ]
                );
            }
        }
    }
}