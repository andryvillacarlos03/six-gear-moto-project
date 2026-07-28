<?php


namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SaleItem extends Model {
    
    protected $fillable = ['sale_id', 'part_id', 'quantity', 'unit_price', 'subtotal'];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'unit_price' => 'float',
            'subtotal' => 'float',
        ];
    }

    public function sale(): BelongsTo { return $this->belongsTo(Sale::class);}
    public function part(): BelongsTo { return $this->belongsTo(Part::class);}
}