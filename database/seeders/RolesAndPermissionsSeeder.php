<?php


namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class RolesAndPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // 1. Define permissions with UX-friendly descriptions
        $permissions = [
            // Inventory & Catalog
            [
                'name' => 'view_catalog',
                'description' => 'View parts, search inventory, and check stock levels.'
            ],
            [
                'name' => 'view_costs',
                'description' => 'View supplier purchase costs and item profit margins.'
            ],
            [
                'name' => 'create_parts',
                'description' => 'Add new parts, SKUs, and items into the catalog.'
            ],
            [
                'name' => 'edit_parts',
                'description' => 'Modify part details, pricing, and reorder levels.'
            ],
            [
                'name' => 'manage_compatibility',
                'description' => 'Link parts to specific motorcycle makes, models, and years.'
            ],
            [
                'name' => 'adjust_stock',
                'description' => 'Manually override or audit physical stock counts (damages, losses).'
            ],

            // Procurement & Suppliers
            [
                'name' => 'view_suppliers',
                'description' => 'View supplier directory and contact information.'
            ],
            [
                'name' => 'manage_suppliers',
                'description' => 'Add, edit, or remove supplier accounts.'
            ],
            [
                'name' => 'create_po',
                'description' => 'Draft purchase orders for restociking inventory.'
            ],
            [
                'name' => 'approve_po',
                'description' => 'Authorize and finalize purchase orders to send to suppliers.'
            ],
            [
                'name' => 'receive_delivery',
                'description' => 'Process incoming supplier deliveries and update moving average costs.'
            ],

            // POS & Sales
            [
                'name' => 'process_sales',
                'description' => 'Access the POS terminal and checkout customer transactions.'
            ],
            [
                'name' => 'apply_discounts',
                'description' => 'Apply custom discounts or price markdowns during checkout.'
            ],
            [
                'name' => 'void_sales',
                'description' => 'Cancel completed receipts and return items back to inventory.'
            ],
            [
                'name' => 'process_returns',
                'description' => 'Handle customer returns for defective or exchanged parts.'
            ],

            // Analytics & System Management
            [
                'name' => 'view_reports',
                'description' => 'Access sales analytics, financial summaries, and low-stock reports.'
            ],
            [
                'name' => 'view_activity_logs',
                'description' => 'View the system audit trail showing who changed what and when.'
            ],
            [
                'name' => 'manage_users',
                'description' => 'Create staff accounts, assign roles, and control access.'
            ],
            [
                'name' => 'manage_settings',
                'description' => 'Configure global store settings, tax rules, and system options.'
            ],
        ];

        // 2. Create or update permissions with descriptions
        foreach ($permissions as $perm) {
            Permission::updateOrCreate(
                ['name' => $perm['name']],
                ['description' => $perm['description']]
            );
        }

        // 3. Assign Roles (Same as before)
        $cashierRole = Role::firstOrCreate(['name' => 'Cashier']);
        $cashierRole->syncPermissions(['view_catalog', 'process_sales']);

        $clerkRole = Role::firstOrCreate(['name' => 'Inventory Clerk']);
        $clerkRole->syncPermissions([
            'view_catalog', 'create_parts', 'manage_compatibility',
            'view_suppliers', 'create_po', 'receive_delivery',
        ]);

        $managerRole = Role::firstOrCreate(['name' => 'Store Manager']);
        $managerRole->syncPermissions([
            'view_catalog', 'view_costs', 'create_parts', 'edit_parts', 'manage_compatibility', 
            'adjust_stock', 'view_suppliers', 'manage_suppliers', 'create_po', 'approve_po', 
            'receive_delivery', 'process_sales', 'apply_discounts', 'void_sales', 
            'process_returns', 'view_reports',
        ]);

        $adminRole = Role::firstOrCreate(['name' => 'Super Admin']);
        $adminRole->syncPermissions(Permission::all());
    }
}