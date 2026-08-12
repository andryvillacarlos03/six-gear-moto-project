<?php

namespace Database\Seeders;

use App\Models\Brand;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class BrandSeeder extends Seeder
{
    /**
     * Curated list of real motorcycle/motor-parts brands — OEM manufacturers
     * plus the aftermarket brands most commonly stocked by motor parts shops.
     * Exposed as a public constant so BrandFactory can draw from the same
     * source of truth for test data.
     */
    public const MOTOR_BRANDS = [
        // --- OEM motorcycle / scooter manufacturers ---
        'Honda',
        'Yamaha',
        'Suzuki',
        'Kawasaki',
        'Kymco',
        'SYM',
        'TVS',
        'Bajaj',
        'Vespa',
        'Piaggio',
        'Harley-Davidson',
        'Ducati',
        'KTM',
        'Royal Enfield',
        'Benelli',
        'CFMoto',
        'Aprilia',
        'Triumph',
        'Rusi',
        'Motorstar',

        // --- Batteries & electrical ---
        'Yuasa',
        'Motolite',
        'GS Battery',
        'NGK',
        'Denso',

        // --- Brakes ---
        'Nissin',
        'Brembo',
        'EBC Brakes',

        // --- Chains, sprockets & drivetrain ---
        'RK Chains',
        'DID',
        'Daido',
        'Diamond Chain',
        'Takasago Chain',

        // --- Tires ---
        'IRC',
        'Michelin',
        'Pirelli',
        'Bridgestone',
        'Dunlop',
        'CST',
        'Shinko',

        // --- Oils & fluids ---
        'Mobil 1',
        'Motul',
        'Shell Advance',
        'Castrol Power1',
        'Repsol',
        'Yamalube',

        // --- Filters & performance ---
        'K&N',
        'HiFlofiltro',
        'Koso',
        'Ohlins',
        'YSS Suspension',

        // --- Generic / catch-all ---
        'Generic / Aftermarket',
    ];

    public function run(): void
    {
        foreach (self::MOTOR_BRANDS as $name) {
            Brand::updateOrCreate(
                ['slug' => Str::slug($name)],
                ['name' => $name, 'is_active' => true]
            );
        }
    }
}