<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stocks', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('part_variant_id')->unique();
            $table->integer('quantity')->default(0);
            $table->integer('reorder_point')->default(0);
            $table->timestamps();

            $table->foreign('part_variant_id')->references('id')->on('part_variants')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stocks');
    }
};