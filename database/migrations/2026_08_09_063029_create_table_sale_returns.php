<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sales_returns', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('rma_number')->unique();
            $table->foreignUuid('sale_id')->constrained('sales')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            // cash | store_credit | exchange
            $table->string('refund_method');
            $table->decimal('refund_amount', 12, 2)->default(0);
            // completed | voided
            $table->string('status')->default('completed');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('rma_number');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales_returns');
    }
};