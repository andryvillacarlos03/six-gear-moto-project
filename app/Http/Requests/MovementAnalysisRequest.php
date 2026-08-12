<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class MovementAnalysisRequest extends FormRequest
{
    public const DEFAULT_DAYS = 30;

    public function authorize(): bool {
   
        return $this->user()?->can('view_reports') ?? false;
    }

    public function rules(): array {
        return [
            'days' => ['nullable', 'integer', 'min:7', 'max:180'],
        ];
    }

    public function days(): int {
        return (int) ($this->validated('days') ?: self::DEFAULT_DAYS);
    }
}