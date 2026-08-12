<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('purchase_orders', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('supplier_id');
          $table->foreignId('created_by')->nullable();

            $table->string('po_number')->unique(); // e.g. PO-202608-0001
            $table->string('status')->default('draft'); // draft, ordered, partially_received, received, cancelled

            $table->date('order_date')->nullable(); // set once the PO is actually placed
            $table->date('expected_date')->nullable();
            $table->text('notes')->nullable();

            $table->timestamps();

            // restrictOnDelete: a supplier with purchase-order history
            // can't be hard-deleted — deactivate it instead (unlike
            // parts.supplier_id, which nulls out since parts should
            // survive a supplier's removal but financial records shouldn't
            // silently lose their supplier).
            $table->foreign('supplier_id')->references('id')->on('suppliers')->restrictOnDelete();
            $table->foreign('created_by')->references('id')->on('users')->nullOnDelete();

            $table->index(['supplier_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('purchase_orders');
    }
};