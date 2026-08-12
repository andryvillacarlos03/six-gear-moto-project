<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Compatibility extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'part_id',
        'vehicle_make',
        'vehicle_model',
        'year_range',
    ];

    public function part(): BelongsTo { return $this->belongsTo(Part::class);}
}