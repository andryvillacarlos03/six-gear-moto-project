<?php


namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockAdjustment extends Model {
    
    protected $fillable = [
        'part_id', 'user_id', 'previous_stock', 'adjusted_stock', 'type', 'remarks',
    ];

    protected function casts(): array {
        return [
            'previous_stock' => 'integer',
            'adjusted_stock' => 'integer',
        ];
    }

    public function part(): BelongsTo { return $this->belongsTo(Part::class);}
    public function user(): BelongsTo { return $this->belongsTo(User::class);}
}