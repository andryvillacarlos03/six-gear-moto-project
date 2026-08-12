<?php

namespace Database\Seeders;


use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{


    /**
     * Seed the application's database.
     */
    public function run(): void {

       $this->call([
                   
                     RolesAndPermissionsSeeder::class,
                     BrandSeeder::class,
                     CategorySeeder::class,
                     SupplierSeeder::class,
                     PartSeeder::class,
                     UserSeeder::class

                  ]
       );
    }
}
