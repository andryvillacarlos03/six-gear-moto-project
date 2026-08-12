<?php

namespace App\Models;

use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Spatie\Activitylog\Models\Activity as SpatieActivity;

class ActivityLog extends SpatieActivity
{

    protected static array $subjectLabels = [

                                                'Brand'              => 'Brand',
                                                'Category'           => 'Category',
                                                'Compatibility'      => 'Vehicle Compatibility',
                                                'Part'               => 'Part',
                                                'PartVariant'        => 'Part Variant',
                                                'PurchaseOrder'      => 'Purchase Order',
                                                'PurchaseOrderItem'  => 'Purchase Order Item',
                                                'ReturnToVendor'     => 'Return to Vendor',
                                                'ReturnToVendorItem' => 'Return to Vendor Item',
                                                'Sale'               => 'Sale',
                                                'SaleItem'           => 'Sale Item',
                                                'SalesReturn'        => 'Sales Return',
                                                'SalesReturnItem'    => 'Sales Return Item',
                                                'Stock'              => 'Stock Record',
                                                'StockAdjustment'    => 'Stock Adjustment',
                                                'Supplier'           => 'Supplier',
                                                'User'               => 'User',
                                            ];


    protected static array $identifierCandidates = [
                                                        'rtv_number',
                                                        'po_number',
                                                        'or_number',
                                                        'rma_number',
                                                        'sku',
                                                        'base_sku',
                                                        'display_name',
                                                        'full_name',
                                                        'name',
                                                        'vehicle_make',
                                                    ];


    protected static array $actionVerbs = [
                                                'created'        => 'created',
                                                'updated'        => 'updated',
                                                'deleted'        => 'removed',
                                                'restored'       => 'restored',
                                                'approved'       => 'approved',
                                                'rejected'       => 'rejected',
                                                'shipped'        => 'shipped',
                                                'completed'      => 'completed',
                                                'voided'         => 'voided',
                                                'status_changed' => 'updated the status of',
                                                'login'          => 'logged in',
                                                'logout'         => 'logged out',
                                            ];

    /** Events that describe something a person did to their own session, not to a record. */
    protected static array $selfEvents = ['login', 'logout'];

    protected static array $hiddenFields = [
        'id', 'created_at', 'updated_at', 'deleted_at', 'slug',
    ];


    protected static array $fieldLabelOverrides = [
                                                        'sku'          => 'SKU',
                                                        'base_sku'     => 'Base SKU',
                                                        'po_number'    => 'PO Number',
                                                        'rtv_number'   => 'RTV Number',
                                                        'or_number'    => 'OR Number',
                                                        'rma_number'   => 'RMA Number',
                                                        'id'           => 'ID',
                                                        'first_name'   => 'First Name',
                                                        'middle_name'  => 'Middle Name',
                                                        'last_name'    => 'Last Name',
                                                        'phone_number' => 'Phone Number',
                                                        'ip'           => 'IP Address',
                                                    ];


    protected static array $currencyFieldHints = [
        'price', 'cost', 'amount', 'total', 'tendered', 'value',
    ];

    protected static array $percentFieldHints = ['pct', 'percent'];

    protected static array $dateFieldHints = ['date'];

    protected static array $enumFields = [
        'status', 'reason', 'payment_method', 'refund_method', 'unit_of_measure',
    ];

    public function getFormattedMessageAttribute(): string {
        $causerName = $this->resolveCauserName();
        $verb = static::$actionVerbs[$this->description] ?? $this->description;

        if (in_array($this->description, static::$selfEvents, true)) {
            return "{$causerName} {$verb}";
        }

        $subjectType = $this->subject_type ? class_basename($this->subject_type) : 'Record';
        $subjectLabel = static::$subjectLabels[$subjectType]
            ?? Str::of($subjectType)->snake(' ')->title()->toString();
        $identifier = $this->resolveSubjectIdentifier();

        $article = preg_match('/^[AEIOU]/i', $subjectLabel) ? 'an' : 'a';
        $sentence = "{$causerName} {$verb} {$article} {$subjectLabel}";

        return $identifier ? "{$sentence} — {$identifier}" : $sentence;
    }

    /**
     * @return array<int, array{field: string, label: string, from: string, to: string}>
     */
    public function getFormattedChangesAttribute(): array {
        $properties = $this->properties;
        $after = $properties['attributes'] ?? [];
        $before = $properties['old'] ?? [];

        if (empty($after)) {
            return [];
        }

        $changes = [];

        foreach ($after as $field => $newValue) {
            if (in_array($field, static::$hiddenFields, true)) {
                continue;
            }

            $oldValue = $before[$field] ?? null;

            if ($oldValue === $newValue) {
                continue;
            }

            $changes[] = [
                'field' => $field,
                'label' => $this->formatFieldLabel($field),
                'from' => $this->formatFieldValue($field, $oldValue),
                'to' => $this->formatFieldValue($field, $newValue),
            ];
        }

        return $changes;
    }

    protected function resolveCauserName(): string {

        if (! $this->causer) {
            return 'System';
        }

        return $this->causer->full_name
            ?? $this->causer->name
            ?? 'Someone';
    }

    protected function resolveSubjectIdentifier(): ?string {

        $attributes = ($this->properties['attributes'] ?? []) + ($this->subject?->getAttributes() ?? []);

        if ($this->subject_type === \App\Models\User::class || array_key_exists('first_name', $attributes)) {
            $name = trim(($attributes['first_name'] ?? '') . ' ' . ($attributes['last_name'] ?? ''));

            if ($name !== '') {
                return $name;
            }
        }

        foreach (static::$identifierCandidates as $candidate) {
            if (! empty($attributes[$candidate])) {
                return (string) $attributes[$candidate];
            }
        }

        if ($this->subject && method_exists($this->subject, 'getDisplayNameAttribute')) {
            return $this->subject->display_name;
        }

        return null;
    }

    protected function formatFieldLabel(string $field): string {
        return static::$fieldLabelOverrides[$field]
            ?? Str::of($field)->replace('_', ' ')->title()->toString();
    }

    protected function formatFieldValue(string $field, mixed $value): string {
        if ($value === null || $value === '') {
            return '—';
        }

        if (is_bool($value)) {
            return $value ? 'Yes' : 'No';
        }

        if ($this->fieldMatchesHint($field, static::$percentFieldHints) && is_numeric($value)) {
            return number_format((float) $value, 2).'%';
        }

        if ($this->fieldMatchesHint($field, static::$currencyFieldHints) && is_numeric($value)) {
            return '₱'.number_format((float) $value, 2);
        }

        if ($this->fieldMatchesHint($field, static::$dateFieldHints)) {
            try {
                return Carbon::parse($value)->format('M j, Y');
            } catch (\Throwable) {
                return (string) $value;
            }
        }

        if (in_array($field, static::$enumFields, true)) {
            return Str::of((string) $value)->replace('_', ' ')->title()->toString();
        }

        return (string) $value;
    }

    protected function fieldMatchesHint(string $field, array $hints): bool {
        foreach ($hints as $hint) {
            if (str_contains($field, $hint)) {
                return true;
            }
        }

        return false;
    }
}