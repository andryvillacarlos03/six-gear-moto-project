<?php

namespace App\Http\Requests\ProcurementAndSupplierManagement;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSupplierRequest extends FormRequest
{
    public function authorize(): bool {

        return $this->user()?->can('update', $this->route('supplier')) ?? false;
    }

    public function rules(): array {
    
        $supplierId = $this->route('supplier')?->id;

        return [
            'name'           => [
                                    'required',
                                    'string',
                                    'max:255',
                                    Rule::unique('suppliers', 'name')->ignore($supplierId),
                                ],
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