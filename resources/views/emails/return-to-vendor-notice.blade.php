<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: Arial, sans-serif; color: #24292e; margin: 0; padding: 0; background: #f4f4f4; }
        .wrap { max-width: 600px; margin: 0 auto; padding: 24px; }
        .card { background: #ffffff; border: 1px solid #e1e4e8; border-radius: 8px; padding: 24px; }
        h1 { font-size: 18px; margin: 0 0 4px; }
        .muted { color: #6a737d; font-size: 13px; margin: 0 0 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; }
        th, td { text-align: left; padding: 8px; border-bottom: 1px solid #e1e4e8; font-size: 13px; }
        th { color: #6a737d; text-transform: uppercase; font-size: 11px; letter-spacing: 0.03em; }
        td.num { text-align: right; }
        th.num { text-align: right; }
        .total-row td { font-weight: 700; border-bottom: none; padding-top: 12px; }
        .notes { margin-top: 20px; padding: 12px; background: #f6f8fa; border-radius: 6px; font-size: 13px; }
    </style>
</head>
<body>
    <div class="wrap">
        <div class="card">
            <h1>Return to Vendor — {{ $returnToVendor->rtv_number }}</h1>
            <p class="muted">
                Sent to {{ $returnToVendor->supplier?->name }} on {{ now()->format('F j, Y') }}
                @if($returnToVendor->purchaseOrder)
                    &middot; Related PO: {{ $returnToVendor->purchaseOrder->po_number }}
                @endif
            </p>

            <p>We're returning the following item(s). Please advise on RMA authorization, credit, or replacement.</p>

            <table>
                <thead>
                    <tr>
                        <th>Part</th>
                        <th>Reason</th>
                        <th class="num">Qty</th>
                        <th class="num">Unit cost</th>
                        <th class="num">Line total</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach ($returnToVendor->items as $item)
                        <tr>
                            <td>
                                {{ $item->variant?->display_name }}<br>
                                <span class="muted">{{ $item->variant?->sku }}</span>
                            </td>
                            <td>{{ ucfirst(str_replace('_', ' ', $item->reason)) }}</td>
                            <td class="num">{{ $item->quantity_returned }}</td>
                            <td class="num">{{ number_format($item->unit_cost, 2) }}</td>
                            <td class="num">{{ number_format($item->line_total, 2) }}</td>
                        </tr>
                    @endforeach
                    <tr class="total-row">
                        <td colspan="4">Total</td>
                        <td class="num">{{ number_format($returnToVendor->total_amount, 2) }}</td>
                    </tr>
                </tbody>
            </table>

            @if ($returnToVendor->notes)
                <div class="notes">
                    <strong>Notes:</strong><br>
                    {{ $returnToVendor->notes }}
                </div>
            @endif
        </div>
    </div>
</body>
</html>