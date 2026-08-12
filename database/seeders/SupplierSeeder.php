<?php

namespace Database\Seeders;

use App\Models\Supplier;
use Illuminate\Database\Seeder;

class SupplierSeeder extends Seeder
{
    public const SUPPLIERS = [
        ['name' => 'Metro Cycle Parts Trading', 'contact_person' => 'Ramon Villar', 'phone' => '09171234567', 'email' => 'sales@metrocycleparts.ph'],
        ['name' => 'Island Motoworks Distributors', 'contact_person' => 'Liza Fernandez', 'phone' => '09189876543', 'email' => 'orders@islandmoto.ph'],
        ['name' => 'Prime Auto & Cycle Supply', 'contact_person' => 'Carlo Dizon', 'phone' => '09209871234', 'email' => 'info@primeautocycle.ph'],
        ['name' => 'National Parts & Accessories Inc.', 'contact_person' => 'Grace Mendoza', 'phone' => '09153334455', 'email' => 'purchasing@nationalparts.ph'],
    ];

    public function run(): void
    {
        foreach (self::SUPPLIERS as $supplier) {
            Supplier::updateOrCreate(
                ['name' => $supplier['name']],
                [
                    'contact_person' => $supplier['contact_person'],
                    'phone' => $supplier['phone'],
                    'email' => $supplier['email'],
                    'address' => 'Cebu, Philippines',
                    'is_active' => true,
                ]
            );
        }
    }
}