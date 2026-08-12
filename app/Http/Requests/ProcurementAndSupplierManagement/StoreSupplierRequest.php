<?php

namespace App\Http\Requests\ProcurementAndSupplierManagement;

use App\Models\Supplier;
use Illuminate\Foundation\Http\FormRequest;

class StoreSupplierRequest extends FormRequest
{
    public function authorize(): bool {
        return $this->user()?->can('create', Supplier::class) ?? false;
    }

    public function rules(): array {
        
        return [
                    'name'           => ['required', 'string', 'max:255', 'unique:suppliers,name'],
                    'contact_person' => ['required', 'string', 'max:255'],
                    'phone'          => ['required', 'string', 'regex:/^09\d{9}$/'],
                    'email'          => ['required', 'email', 'max:255'],
                    'address'        => ['required', 'string', 'max:1000'],
                    'is_active'      => ['required', 'boolean'],
                ];
    }

    public function messages(): array {

        return [
            'name.unique' => 'A supplier with this name already exists.',
            'phone.regex' => 'Phone must be an 11-digit PH mobile number starting with 09 (e.g. 09171234567).',
        ];
    }
}