<?php

namespace App\Helper;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;


class Auditor {

    public static function log(Model $subject, string $event, array $properties = [], ?Model $causer = null): void {
        activity()
            ->performedOn($subject)
            ->causedBy($causer ?? Auth::user())
            ->withProperties($properties)
            ->log($event);
    }

    public static function created(Model $subject, ?Model $causer = null): void {
        static::log($subject, 'created', [
            'attributes' => static::displayableAttributes($subject),
        ], $causer);
    }

    public static function updated(Model $subject, ?Model $causer = null): void {
        $changes = collect($subject->getChanges())
            ->except(static::$sensitiveFields)
            ->except(['updated_at'])
            ->toArray();

        if (empty($changes)) {
            return;
        }

        $old = collect($subject->getOriginal())
            ->only(array_keys($changes))
            ->toArray();

        static::log($subject, 'updated', [
            'attributes' => $changes,
            'old' => $old,
        ], $causer);
    }

    public static function deleted(Model $subject, ?Model $causer = null): void
    {
        static::log($subject, 'deleted', [
            'attributes' => static::displayableAttributes($subject),
        ], $causer);
    }

    /**
     * Log a status transition — the most common event across purchase
     * orders, returns to vendor, and sales returns. Reads cleanly in the
     * feed: "Juan Cruz updated the status of a Return to Vendor — RTV-202608-0003".
     */
    public static function statusChanged(Model $subject, string $from, string $to, ?Model $causer = null): void
    {
        if ($from === $to) {
            return;
        }

        static::log($subject, 'status_changed', [
            'attributes' => ['status' => $to],
            'old' => ['status' => $from],
        ], $causer);
    }

    /** Columns that should never surface in a human-facing feed, on any model. */
    protected static array $sensitiveFields = ['password', 'remember_token'];

    /** Attributes worth showing in a feed — skips ids/timestamps/soft-delete columns and secrets. */
    protected static function displayableAttributes(Model $subject): array
    {
        return collect($subject->getAttributes())
            ->except(['id', 'created_at', 'updated_at', 'deleted_at', 'email_verified_at'])
            ->except(static::$sensitiveFields)
            ->toArray();
    }
}