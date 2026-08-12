<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void {
        $admin = User::factory()->create([
            'first_name' => 'Ritz',
            'last_name' => 'Gwapo',
            'email' => 'admin@gmail.com',
        ]);
        $admin->assignRole('admin');

        $manager = User::factory()->create([
            'first_name' => 'Store',
            'last_name' => 'Manager',
            'email' => 'manager@gmail.com',
        ]);
        $manager->assignRole('Store Manager');

        $clerk = User::factory()->create([
            'first_name' => 'Inventory',
            'last_name' => 'Clerk',
            'email' => 'clerk@gmail.com',
        ]);
        $clerk->assignRole('Inventory Clerk');

        $cashier = User::factory()->create([
            'first_name' => 'Main',
            'last_name' => 'Cashier',
            'email' => 'cashier@gmail.com',
        ]);
        $cashier->assignRole('Cashier');

        User::factory(10)->create()->each(function ($user) {
            $user->assignRole('Cashier');
        });
    }
}