<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('return_to_vendors', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('supplier_id');
            $table->uuid('purchase_order_id')->nullable(); // originating PO, if the returned stock came from one
            $table->foreignId('created_by')->nullable();

            $table->string('rtv_number')->unique(); // e.g. RTV-202608-0003
            $table->string('status')->default('draft'); // draft, pending_approval, shipped, completed, rejected

            $table->text('notes')->nullable();

            $table->timestamps();

            // restrictOnDelete: mirrors purchase_orders.supplier_id — a
            // supplier with return history can't be hard-deleted,
            // deactivate it instead.
            $table->foreign('supplier_id')->references('id')->on('suppliers')->restrictOnDelete();
            // nullOnDelete: unlike supplier_id, the PO link is informational
            // only — a return should survive its originating PO being removed.
            $table->foreign('purchase_order_id')->references('id')->on('purchase_orders')->nullOnDelete();
            $table->foreign('created_by')->references('id')->on('users')->nullOnDelete();

            $table->index(['supplier_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('return_to_vendors');
    }
};