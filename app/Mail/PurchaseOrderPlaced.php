<?php

namespace App\Mail;

use App\Models\PurchaseOrder;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PurchaseOrderPlaced extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    /**
     * @param  PurchaseOrder  $purchaseOrder  Expected to already have
     *   'supplier' and 'items.variant.part' eager-loaded — the service
     *   layer takes care of that before dispatching this mail.
     */
    public function __construct(public readonly PurchaseOrder $purchaseOrder) {}

    public function envelope(): Envelope {
        return new Envelope(
            subject: "Purchase Order {$this->purchaseOrder->po_number} — ".config('app.name'),
        );
    }

    public function content(): Content {
        return new Content(
            view: 'emails.purchase-order',
            with: [
                'purchaseOrder' => $this->purchaseOrder,
                'supplier' => $this->purchaseOrder->supplier,
                'items' => $this->purchaseOrder->items,
                'totalAmount' => $this->purchaseOrder->total_amount,
            ],
        );
    }
}