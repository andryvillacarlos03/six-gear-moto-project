<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Purchase Order {{ $purchaseOrder->po_number }}</title>
</head>
<body style="margin:0; padding:0; background:#f4f1ea; font-family: Arial, Helvetica, sans-serif; color:#17191b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ea; padding:24px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:8px; overflow:hidden; border:1px solid #e2ded2;">

          {{-- Header --}}
          <tr>
            <td style="background:#17191b; padding:22px 28px;">
              <div style="font-family: monospace; font-size:11px; letter-spacing:0.08em; color:#e2a336; text-transform:uppercase; margin-bottom:6px;">
                Purchase Order
              </div>
              <div style="font-size:20px; font-weight:700; color:#ffffff;">
                {{ $purchaseOrder->po_number }}
              </div>
            </td>
          </tr>

          {{-- Greeting --}}
          <tr>
            <td style="padding:24px 28px 4px;">
              <p style="margin:0 0 12px; font-size:14px; line-height:1.6;">
                Hi {{ $supplier->contact_person ?? $supplier->name }},
              </p>
              <p style="margin:0 0 16px; font-size:14px; line-height:1.6;">
                Please see the purchase order details below. Let us know if anything needs adjusting before you
                proceed with fulfillment.
              </p>
            </td>
          </tr>

          {{-- Order meta --}}
          <tr>
            <td style="padding:0 28px 20px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2ded2; border-radius:6px;">
                <tr>
                  <td style="padding:12px 16px; border-bottom:1px solid #e2ded2; width:50%;">
                    <div style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.03em; color:#8f8577;">Order date</div>
                    <div style="font-size:13px; font-weight:600; margin-top:2px;">
                      {{ optional($purchaseOrder->order_date)->format('M j, Y') ?? '—' }}
                    </div>
                  </td>
                  <td style="padding:12px 16px; border-bottom:1px solid #e2ded2; width:50%;">
                    <div style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.03em; color:#8f8577;">Expected date</div>
                    <div style="font-size:13px; font-weight:600; margin-top:2px;">
                      {{ optional($purchaseOrder->expected_date)->format('M j, Y') ?? '—' }}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:12px 16px;">
                    <div style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.03em; color:#8f8577;">Ship to</div>
                    <div style="font-size:13px; font-weight:600; margin-top:2px;">{{ config('app.name') }}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          {{-- Line items --}}
          <tr>
            <td style="padding:0 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                <thead>
                  <tr>
                    <th align="left" style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.03em; color:#8f8577; padding:0 8px 8px 0; border-bottom:2px solid #17191b;">Part</th>
                    <th align="right" style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.03em; color:#8f8577; padding:0 8px 8px; border-bottom:2px solid #17191b;">Qty</th>
                    <th align="right" style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.03em; color:#8f8577; padding:0 8px 8px; border-bottom:2px solid #17191b;">Unit cost</th>
                    <th align="right" style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.03em; color:#8f8577; padding:0 0 8px 8px; border-bottom:2px solid #17191b;">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  @foreach ($items as $item)
                    <tr>
                      <td style="padding:10px 8px 10px 0; border-bottom:1px solid #ecebe5; font-size:13px;">
                        <div style="font-weight:600;">{{ $item->variant?->display_name ?? '(part removed)' }}</div>
                        <div style="font-family:monospace; font-size:11px; color:#8f8577; margin-top:2px;">
                          {{ $item->variant?->sku }}
                        </div>
                      </td>
                      <td align="right" style="padding:10px 8px; border-bottom:1px solid #ecebe5; font-size:13px;">
                        {{ $item->quantity_ordered }}
                      </td>
                      <td align="right" style="padding:10px 8px; border-bottom:1px solid #ecebe5; font-size:13px;">
                        &#8369;{{ number_format((float) $item->unit_cost, 2) }}
                      </td>
                      <td align="right" style="padding:10px 0 10px 8px; border-bottom:1px solid #ecebe5; font-size:13px; font-weight:700;">
                        &#8369;{{ number_format($item->quantity_ordered * (float) $item->unit_cost, 2) }}
                      </td>
                    </tr>
                  @endforeach
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="3" align="right" style="padding:14px 8px 0 0; font-size:13px; color:#8f8577; font-weight:600;">
                      Total amount
                    </td>
                    <td align="right" style="padding:14px 0 0 8px; font-size:16px; font-weight:700; color:#c4552c;">
                      &#8369;{{ number_format((float) $totalAmount, 2) }}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </td>
          </tr>

          {{-- Notes --}}
          @if ($purchaseOrder->notes)
            <tr>
              <td style="padding:20px 28px 4px;">
                <div style="font-size:10.5px; text-transform:uppercase; letter-spacing:0.03em; color:#8f8577; margin-bottom:6px;">Notes</div>
                <div style="font-size:13px; line-height:1.6; background:#f4f1ea; border-radius:6px; padding:12px 14px;">
                  {{ $purchaseOrder->notes }}
                </div>
              </td>
            </tr>
          @endif

          {{-- Footer --}}
          <tr>
            <td style="padding:28px; border-top:1px solid #e2ded2; margin-top:20px;">
              <p style="margin:0; font-size:12px; color:#8f8577; line-height:1.6;">
                This purchase order was generated automatically by {{ config('app.name') }}. If you have any
                questions, please reply to this email or contact us directly.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>