<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

class CreateActivityLogTable extends Migration
{
    public function up()
    {
        Schema::connection(config('activitylog.database_connection'))->create(config('activitylog.table_name'), function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->string('log_name')->nullable();
            $table->text('description');
            // subject models (Part, Category, Brand, Supplier, PurchaseOrder,
            // ReturnToVendor, Sale, SalesReturn, ...) use UUID primary keys,
            // so subject_id needs to be a uuid column, not the default
            // unsignedBigInteger — otherwise every insert truncates the UUID.
            $table->nullableUuidMorphs('subject', 'subject');
            // causer is always a User, which still uses an auto-increment
            // integer PK, so the default bigint morph is correct here.
            $table->nullableMorphs('causer', 'causer');
            $table->json('properties')->nullable();
            $table->timestamps();
            $table->index('log_name');
        });
    }

    public function down()
    {
        Schema::connection(config('activitylog.database_connection'))->dropIfExists(config('activitylog.table_name'));
    }
}