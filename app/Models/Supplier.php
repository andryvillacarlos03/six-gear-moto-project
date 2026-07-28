<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Supplier extends Model {
    use SoftDeletes;

    protected $fillable = ['name', 'slug', 'contact_person', 'phone', 'address'];

    protected static function booted(): void {
        static::creating(function (Supplier $supplier) {
            if (empty($supplier->slug)) {
                $supplier->slug = Str::slug($supplier->name);
            }
        });
    }

    public function parts(): HasMany {return $this->hasMany(Part::class);}

    public function purchaseOrders(): HasMany {return $this->hasMany(PurchaseOrder::class);}
}