<?php

namespace App\Http\Requests;

use App\Services\AnalyticsAndReportingServices;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ExecutiveDashboardRequest extends FormRequest
{
    public function authorize(): bool {
        return $this->user()?->can('view_reports') ?? false;
    }

    public function rules(): array {
        return [
            'range' => ['nullable', 'string', Rule::in(AnalyticsAndReportingServices::RANGES)],
        ];
    }

  
    public function range(): string {
        return $this->validated('range') ?: AnalyticsAndReportingServices::DEFAULT_RANGE;
    }
}