<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('compatibilities', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('part_id');
            $table->string('vehicle_make');
            $table->string('vehicle_model');
            $table->string('year_range')->nullable(); // e.g. "2018-2023"
            $table->timestamps();

            $table->foreign('part_id')->references('id')->on('parts')->cascadeOnDelete();
            $table->index(['vehicle_make', 'vehicle_model']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('compatibilities');
    }
};