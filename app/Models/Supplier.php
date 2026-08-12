<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Supplier extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'name',
        'contact_person',
        'phone',
        'email',
        'address',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function parts(): HasMany { return $this->hasMany(Part::class);}

    public function purchaseOrders(): HasMany { return $this->hasMany(PurchaseOrder::class);}

    public function returnsToVendor(): HasMany { return $this->hasMany(ReturnToVendor::class);}
}