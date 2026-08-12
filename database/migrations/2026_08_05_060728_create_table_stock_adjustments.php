<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stock_adjustments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('stock_id');
            $table->uuid('user_id')->nullable(); // who made the change

            $table->integer('quantity_change'); // positive = stock in, negative = stock out
            $table->integer('quantity_after'); // running balance snapshot
            $table->string('reason'); // e.g. purchase_receipt, pos_sale, manual_count, return, damage
            $table->text('notes')->nullable();

            $table->timestamps();

            $table->foreign('stock_id')->references('id')->on('stocks')->cascadeOnDelete();
            $table->index(['stock_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_adjustments');
    }
};