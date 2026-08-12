<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Compatibility;
use App\Models\Part;
use App\Models\PartVariant;
use App\Models\Stock;
use App\Models\Supplier;
use Illuminate\Database\Seeder;

class PartSeeder extends Seeder
{
    /**
     * Hand-picked sample parts, mirroring real motor-shop inventory, each
     * tied to a real leaf category and brand from BrandSeeder/CategorySeeder.
     * Run BrandSeeder + CategorySeeder + SupplierSeeder before this one.
     */
    public function run(): void
    {
        $supplierId = Supplier::query()->inRandomOrder()->value('id');

        $samples = [
            [
                'name' => 'Brake pad set',
                'category' => 'Brake Pads',
                'brand' => 'Nissin',
                'base_sku' => 'BRK-YAM-001',
                'unit' => 'set',
                'variants' => [
                    ['label' => 'Front', 'sku' => 'BRK-YAM-001-F', 'barcode' => '4801234567891', 'cost' => 550, 'price' => 850, 'qty' => 24, 'reorder' => 8],
                    ['label' => 'Rear', 'sku' => 'BRK-YAM-001-R', 'barcode' => '4801234567892', 'cost' => 500, 'price' => 780, 'qty' => 6, 'reorder' => 8],
                ],
                'compatibility' => [
                    ['make' => 'Yamaha', 'model' => 'Mio i125', 'years' => '2018-2023'],
                    ['make' => 'Yamaha', 'model' => 'Aerox 155', 'years' => '2017-2023'],
                ],
            ],
            [
                'name' => 'Chain sprocket kit',
                'category' => 'Chain & Sprockets',
                'brand' => 'RK Chains',
                'base_sku' => 'DRV-HON-014',
                'unit' => 'kit',
                'variants' => [
                    ['label' => '14T', 'sku' => 'DRV-HON-014-14', 'barcode' => '4801234567901', 'cost' => 780, 'price' => 1150, 'qty' => 9, 'reorder' => 5],
                    ['label' => '15T', 'sku' => 'DRV-HON-014-15', 'barcode' => '4801234567902', 'cost' => 820, 'price' => 1200, 'qty' => 3, 'reorder' => 5],
                    ['label' => '16T', 'sku' => 'DRV-HON-014-16', 'barcode' => '4801234567903', 'cost' => 820, 'price' => 1200, 'qty' => 0, 'reorder' => 5],
                ],
                'compatibility' => [
                    ['make' => 'Honda', 'model' => 'XRM 125', 'years' => '2016-2023'],
                ],
            ],
            [
                'name' => 'CDI ignition unit',
                'category' => 'CDI Unit',
                'brand' => 'Denso',
                'base_sku' => 'ELC-SUZ-022',
                'unit' => 'piece',
                'variants' => [
                    ['label' => null, 'sku' => 'ELC-SUZ-022', 'barcode' => '4801234567910', 'cost' => 950, 'price' => 1450, 'qty' => 12, 'reorder' => 4],
                ],
                'compatibility' => [
                    ['make' => 'Suzuki', 'model' => 'Raider 150', 'years' => '2015-2022'],
                ],
            ],
            [
                'name' => 'Piston ring set',
                'category' => 'Pistons & Rings',
                'brand' => 'Honda',
                'base_sku' => 'ENG-YAM-009',
                'unit' => 'set',
                'variants' => [
                    ['label' => '0.25 oversize', 'sku' => 'ENG-YAM-009-25', 'barcode' => '4801234567920', 'cost' => 420, 'price' => 620, 'qty' => 0, 'reorder' => 6],
                    ['label' => '0.50 oversize', 'sku' => 'ENG-YAM-009-50', 'barcode' => '4801234567921', 'cost' => 440, 'price' => 640, 'qty' => 5, 'reorder' => 6],
                ],
                'compatibility' => [
                    ['make' => 'Yamaha', 'model' => 'Mio Sporty', 'years' => '2010-2018'],
                ],
            ],
            [
                'name' => 'Headlight assembly',
                'category' => 'Headlight',
                'brand' => 'Honda',
                'base_sku' => 'BDY-HON-031',
                'unit' => 'piece',
                'variants' => [
                    ['label' => null, 'sku' => 'BDY-HON-031', 'barcode' => '4801234567930', 'cost' => 650, 'price' => 980, 'qty' => 18, 'reorder' => 5],
                ],
                'compatibility' => [
                    ['make' => 'Honda', 'model' => 'Click 125i', 'years' => '2019-2023'],
                ],
            ],
            [
                'name' => 'Carburetor assembly',
                'category' => 'Carburetor & Fuel Injection',
                'brand' => 'Generic / Aftermarket',
                'base_sku' => 'ENG-GEN-004',
                'unit' => 'piece',
                'variants' => [
                    ['label' => null, 'sku' => 'ENG-GEN-004', 'barcode' => '4801234567940', 'cost' => 1400, 'price' => 2100, 'qty' => 5, 'reorder' => 3],
                ],
                'compatibility' => [
                    ['make' => 'Suzuki', 'model' => 'Smash 115', 'years' => '2012-2020'],
                ],
            ],
        ];

        foreach ($samples as $sample) {
            $category = Category::where('name', $sample['category'])->first();
            $brand = Brand::where('name', $sample['brand'])->first();

            if (! $category) {
                $this->command?->warn("Skipping '{$sample['name']}': category '{$sample['category']}' not found. Run CategorySeeder first.");
                continue;
            }

            $part = Part::updateOrCreate(
                ['base_sku' => $sample['base_sku']],
                [
                    'name' => $sample['name'],
                    'category_id' => $category->id,
                    'brand_id' => $brand?->id,
                    'supplier_id' => $supplierId,
                    'unit_of_measure' => $sample['unit'],
                    'is_active' => true,
                ]
            );

            foreach ($sample['variants'] as $v) {
                $variant = PartVariant::updateOrCreate(
                    ['sku' => $v['sku']],
                    [
                        'part_id' => $part->id,
                        'attribute_label' => $v['label'],
                        'barcode' => $v['barcode'],
                        'cost_price' => $v['cost'],
                        'selling_price' => $v['price'],
                        'is_active' => true,
                    ]
                );

                Stock::updateOrCreate(
                    ['part_variant_id' => $variant->id],
                    ['quantity' => $v['qty'], 'reorder_point' => $v['reorder']]
                );
            }

            foreach ($sample['compatibility'] as $c) {
                Compatibility::updateOrCreate(
                    [
                        'part_id' => $part->id,
                        'vehicle_make' => $c['make'],
                        'vehicle_model' => $c['model'],
                    ],
                    ['year_range' => $c['years']]
                );
            }
        }
    }
}