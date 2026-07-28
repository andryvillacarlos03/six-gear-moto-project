<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class MotorcycleModel extends Model
{
    protected $fillable = ['make', 'model', 'year'];

    protected function casts(): array {
        return ['year' => 'integer'];
    }

    protected function fullName(): Attribute {
        return Attribute::make(
            get: fn (): string => trim("{$this->make} {$this->model} " . ($this->year ? "({$this->year})" : ''))
        );
    }

    public function parts(): BelongsToMany { return $this->belongsToMany(Part::class, 'motorcycle_model_part');}
}