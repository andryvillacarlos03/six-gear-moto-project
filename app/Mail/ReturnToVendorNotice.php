<?php

namespace App\Mail;

use App\Models\ReturnToVendor;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class ReturnToVendorNotice extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public ReturnToVendor $returnToVendor) {
        $this->returnToVendor->loadMissing(['supplier', 'items.variant.part']);
    }

    public function build(): self {
        return $this
            ->subject("Return Notice {$this->returnToVendor->rtv_number} — {$this->returnToVendor->supplier?->name}")
            ->view('emails.return-to-vendor-notice')
            ->with([
                'returnToVendor' => $this->returnToVendor,
            ]);
    }
}