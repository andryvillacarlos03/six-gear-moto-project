<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('return_to_vendor_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('return_to_vendor_id');
            $table->uuid('part_variant_id'); // returned at the variant level, same granularity as stock/PO items

            $table->integer('quantity_returned')->default(0);
            $table->decimal('unit_cost', 12, 2)->default(0); // cost snapshot at time of return
            $table->string('reason'); // defective, wrong_item, damaged_in_transit, excess_stock

            $table->timestamps();

            $table->foreign('return_to_vendor_id')->references('id')->on('return_to_vendors')->cascadeOnDelete();
            // restrictOnDelete: a variant with return history can't be
            // hard-deleted, same reasoning as purchase_order_items.
            $table->foreign('part_variant_id')->references('id')->on('part_variants')->restrictOnDelete();

            $table->index('return_to_vendor_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('return_to_vendor_items');
    }
};