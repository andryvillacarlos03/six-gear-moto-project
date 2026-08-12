<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('part_variants', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('part_id');

            // e.g. "Front" / "Rear", "0.50 oversize", "15T" — null for parts with a single variant
            $table->string('attribute_label')->nullable();
            $table->string('sku')->unique();
            $table->string('barcode')->nullable()->unique();

            $table->decimal('cost_price', 12, 2)->default(0);
            $table->decimal('selling_price', 12, 2)->default(0);

            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('part_id')->references('id')->on('parts')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('part_variants');
    }
};