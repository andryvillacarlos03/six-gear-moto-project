<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('purchase_order_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('purchase_order_id');
            $table->uuid('part_variant_id'); // ordering happens at the variant level, same granularity as stock

            $table->integer('quantity_ordered')->default(0);
            $table->integer('quantity_received')->default(0); // incremented as deliveries come in
            $table->decimal('unit_cost', 12, 2)->default(0); // cost at time of order — kept separate from part_variants.cost_price, which may drift later

            $table->timestamps();

            $table->foreign('purchase_order_id')->references('id')->on('purchase_orders')->cascadeOnDelete();
            // restrictOnDelete: a variant with order history can't be
            // hard-deleted; it can still be soft-deleted (part_variants
            // already has SoftDeletes) without breaking this link.
            $table->foreign('part_variant_id')->references('id')->on('part_variants')->restrictOnDelete();

            $table->index('purchase_order_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('purchase_order_items');
    }
};