import React, { useState, useMemo } from "react";
import { Head, useForm } from "@inertiajs/react";
import {
  Search,
  Truck,
  Package,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Building2,
  CalendarClock,
  StickyNote,
  Ban,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";
import { flashModal } from "@/tools/tools";

// ---------------------------------------------------------------------
// GOODS RECEIPT — live data
//
// `orders` comes from
// ProcurementAndSupplierManagementServices@goods_receipt_index_service
// via ProcurementAndSupplierManagementController@goods_receipt_index —
// every purchase order with status = 'ordered' that still has at least
// one item where quantity_received < quantity_ordered. Each order
// carries its items (part_name, sku, quantity_ordered,
// quantity_received, unit_cost).
//
// Submitting calls goods_receipt_store on
// ProcurementAndSupplierManagementController, which bumps
// quantity_received on each item, increments Stock, and logs a
// StockAdjustment(reason: purchase_receipt) — the same reason the
// Supplier Directory's total_spend / last_restock_at already reads
// from, so completed receipts show up there automatically.
// ---------------------------------------------------------------------

const peso = (n) => `₱${Number(n ?? 0).toLocaleString("en-PH")}`;

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })
    : "—";

function poCompletion(order) {
  const totalOrdered = order.items.reduce((s, i) => s + i.quantity_ordered, 0);
  const totalReceived = order.items.reduce((s, i) => s + i.quantity_received, 0);
  return totalOrdered === 0 ? 0 : Math.round((totalReceived / totalOrdered) * 100);
}

function poStatus(order) {
  const pct = poCompletion(order);
  if (pct === 0) return { label: "Awaiting receipt", tone: "pending" };
  if (pct === 100) return { label: "Fully received", tone: "complete" };
  return { label: "Partially received", tone: "partial" };
}

function GoodsReceipt({ orders = [] }) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(orders[0]?.id ?? null);

  const filtered = orders.filter((o) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return o.po_number.toLowerCase().includes(q) || (o.supplier_name ?? "").toLowerCase().includes(q);
  });

  const selected = orders.find((o) => o.id === selectedId) ?? filtered[0];

  return (
    
    <div className="grc-root">
      <Head title="Goods Receipt"/>
      <div className="grc-header">
        <div>
          <div className="grc-eyebrow">PROCUREMENT / GOODS RECEIPT</div>
          <h1 className="grc-title">Goods Receipt</h1>
          <p className="grc-subtitle">
            <b>{orders.length}</b> orders awaiting receipt
          </p>
        </div>
      </div>

      <div className="grc-layout">
        {/* LEFT: orders to receive */}
        <div className="grc-panel">
          <div className="grc-panel-head">
            <div className="grc-search">
              <Search size={14} />
              <input placeholder="Search PO number or supplier…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          <div className="grc-list">
            {filtered.length === 0 ? (
              <div className="grc-empty">
                {orders.length === 0 ? (
                  <>
                    <Truck size={22} />
                    <div className="grc-empty-title">Nothing to receive</div>
                    <div className="grc-empty-sub">Every placed order has been fully received.</div>
                  </>
                ) : (
                  <>
                    <Search size={22} />
                    <div className="grc-empty-title">No orders match "{search}"</div>
                    <div className="grc-empty-sub">Try a different PO number or supplier.</div>
                  </>
                )}
              </div>
            ) : (
              filtered.map((order) => {
                const status = poStatus(order);
                const pct = poCompletion(order);
                return (
                  <div
                    key={order.id}
                    className={`grc-row ${selected?.id === order.id ? "is-selected" : ""}`}
                    onClick={() => setSelectedId(order.id)}
                  >
                    <div className="grc-row-top">
                      <span className="grc-row-po">{order.po_number}</span>
                      <span className={`grc-pill grc-pill-${status.tone}`}>{status.label}</span>
                    </div>
                    <div className="grc-row-meta">
                      <Building2 size={11} />
                      {order.supplier_name}
                    </div>
                    <div className="grc-row-progress">
                      <div className="grc-progress-track">
                        <div className={`grc-progress-fill grc-progress-${status.tone}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="grc-progress-pct">{pct}%</span>
                    </div>
                    <div className="grc-row-date">
                      <CalendarClock size={11} />
                      Ordered {formatDate(order.order_date)}
                      {order.expected_date && <span> · Expected {formatDate(order.expected_date)}</span>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: receiving manifest */}
        <div className="grc-panel">
          {!selected ? (
            <div className="grc-empty">
              <Ban size={22} />
              <div className="grc-empty-title">Select an order</div>
              <div className="grc-empty-sub">Pick an order on the left to begin receiving.</div>
            </div>
          ) : (
            <ReceivingForm key={selected.id} order={selected} />
          )}
        </div>
      </div>

      <style>{`
        .grc-root {
          --bg: #17191b;
          --surface: #1e2224;
          --surface-raised: #262b2e;
          --surface-sunken: #141617;
          --border: #33383b;
          --text: #eae7e0;
          --text-muted: #8f979b;
          --amber: #e2a336;
          --amber-dim: #6b552a;
          --rust: #c4552c;
          --red: #d9695f;
          --green: #7cb88a;
          --sky: #6fa8c9;

          font-family: 'Inter', sans-serif;
          background: var(--bg);
          color: var(--text);
          min-height: 100vh;
          box-sizing: border-box;
          padding: 24px 28px 40px;
        }
        .grc-root * { box-sizing: border-box; }

        .grc-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
        .grc-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .grc-title { font-size: 22px; font-weight: 700; margin: 0; }
        .grc-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }
        .grc-subtitle b { color: var(--amber); }

        .grc-layout { display: grid; grid-template-columns: 400px 1fr; gap: 16px; align-items: start; }
        .grc-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }

        .grc-panel-head { padding: 14px 16px; border-bottom: 1px solid var(--border); }
        .grc-search { display: flex; align-items: center; gap: 8px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 0 10px; height: 36px; }
        .grc-search svg { color: var(--text-muted); flex-shrink: 0; }
        .grc-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 13px; font-family: 'Inter', sans-serif; }

        .grc-list { max-height: 640px; overflow-y: auto; }
        .grc-row { padding: 13px 16px; border-bottom: 1px solid var(--border); cursor: pointer; display: flex; flex-direction: column; gap: 7px; }
        .grc-row:hover { background: var(--surface-raised); }
        .grc-row.is-selected { background: var(--surface-raised); box-shadow: inset 2px 0 0 var(--amber); }

        .grc-row-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .grc-row-po { font-family: 'JetBrains Mono', monospace; font-size: 12.5px; font-weight: 600; }
        .grc-row-meta { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--text-muted); }
        .grc-row-date { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-muted); }

        .grc-pill { font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 100px; white-space: nowrap; }
        .grc-pill-pending { background: rgba(226, 163, 54, 0.15); color: var(--amber); }
        .grc-pill-partial { background: rgba(111, 168, 201, 0.15); color: var(--sky); }
        .grc-pill-complete { background: rgba(124, 184, 138, 0.15); color: var(--green); }

        .grc-row-progress { display: flex; align-items: center; gap: 8px; }
        .grc-progress-track { flex: 1; height: 5px; border-radius: 3px; background: var(--surface-sunken); overflow: hidden; }
        .grc-progress-fill { height: 100%; border-radius: 3px; }
        .grc-progress-pending { background: var(--amber); }
        .grc-progress-partial { background: var(--sky); }
        .grc-progress-complete { background: var(--green); }
        .grc-progress-pct { font-size: 10.5px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; }

        .grc-empty { padding: 48px 16px; text-align: center; color: var(--text-muted); font-size: 12.5px; }
        .grc-empty svg { margin-bottom: 10px; opacity: 0.6; }
        .grc-empty-title { font-size: 13px; color: var(--text); margin-bottom: 4px; }
        .grc-empty-sub { font-size: 12px; }

        /* --- manifest / detail panel --- */
        .grc-manifest-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 18px 20px; border-bottom: 1px solid var(--border); }
        .grc-manifest-kicker { display: flex; align-items: center; gap: 6px; font-family: 'JetBrains Mono', monospace; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); }
        .grc-manifest-po { font-family: 'JetBrains Mono', monospace; font-size: 19px; font-weight: 700; margin-top: 4px; }
        .grc-manifest-supplier { font-size: 12.5px; color: var(--text-muted); margin-top: 3px; }
        .grc-manifest-count { text-align: right; }
        .grc-manifest-count-label { font-size: 10.5px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
        .grc-manifest-count-value { font-size: 15px; font-weight: 700; margin-top: 2px; }

        .grc-body { padding: 18px 20px; }

        .grc-items-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .grc-items-table th { text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--text-muted); font-weight: 600; padding: 0 10px 9px; border-bottom: 1px solid var(--border); }
        .grc-items-table th.grc-num { text-align: right; }
        .grc-items-table td { padding: 11px 10px; border-bottom: 1px solid var(--border); vertical-align: middle; }
        .grc-items-table td.grc-num { text-align: right; font-family: 'JetBrains Mono', monospace; }
        .grc-items-table tr:last-child td { border-bottom: none; }

        .grc-part-name { font-weight: 600; color: var(--text); }
        .grc-part-sku { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); margin-top: 2px; }

        .grc-qty-input {
          width: 76px; height: 32px; background: var(--surface-sunken); border: 1px solid var(--border);
          border-radius: 6px; color: var(--text); font-size: 12.5px; text-align: right; padding: 0 9px;
          font-family: 'JetBrains Mono', monospace;
        }
        .grc-qty-input:focus { outline: none; border-color: var(--amber-dim); }
        .grc-qty-input.is-short { border-color: var(--amber); background: rgba(226, 163, 54, 0.08); }

        .grc-complete-tag { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 600; color: var(--green); }

        .grc-warning {
          display: flex; align-items: flex-start; gap: 9px; background: rgba(226, 163, 54, 0.08);
          border: 1px solid rgba(226, 163, 54, 0.22); color: var(--text-muted); border-radius: 8px;
          padding: 11px 13px; font-size: 12px; line-height: 1.5; margin-top: 16px;
        }
        .grc-warning svg { flex-shrink: 0; margin-top: 1px; color: var(--amber); }

        .grc-field { margin-top: 18px; }
        .grc-field label { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); margin-bottom: 6px; }
        .grc-textarea {
          width: 100%; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px;
          color: var(--text); font-size: 13px; padding: 9px 11px; resize: vertical; font-family: 'Inter', sans-serif;
        }
        .grc-textarea:focus { outline: none; border-color: var(--amber-dim); }

        .grc-footer { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-top: 20px; padding-top: 18px; border-top: 1px solid var(--border); }
        .grc-footer-note { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--text-muted); }
        .grc-footer-totals { display: flex; align-items: center; gap: 16px; }
        .grc-total-label { font-size: 10.5px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
        .grc-total-value { font-size: 16px; font-weight: 700; font-family: 'JetBrains Mono', monospace; }

        .grc-btn-primary {
          display: inline-flex; align-items: center; gap: 7px; background: var(--amber); color: #201803; border: none;
          font-weight: 600; font-size: 12.5px; padding: 0 16px; height: 38px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .grc-btn-primary:hover { filter: brightness(1.06); }
        .grc-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

        .grc-error { margin-top: 12px; font-size: 12px; color: var(--rust); }

        @media (max-width: 900px) {
          .grc-layout { grid-template-columns: 1fr; }
          .grc-manifest-head { flex-direction: column; }
          .grc-footer { flex-direction: column; align-items: flex-start; }
        }
      `}</style>
    </div>
  );
}

// --- Receiving manifest / form for the selected order -----------------

function ReceivingForm({ order }) {
  const remainingFor = (item) => item.quantity_ordered - item.quantity_received;

  const initialItems = useMemo(
    () =>
      order.items
        .filter((item) => remainingFor(item) > 0)
        .map((item) => ({
          purchase_order_item_id: item.id,
          quantity_received_now: remainingFor(item),
        })),
    [order]
  );

  const form = useForm({
    items: initialItems,
    notes: "",
  });

  const qtyFor = (itemId) => form.data.items.find((row) => row.purchase_order_item_id === itemId)?.quantity_received_now ?? 0;

  const setQty = (itemId, value, max) => {
    const clamped = Math.max(0, Math.min(max, Number(value) || 0));
    form.setData(
      "items",
      form.data.items.map((row) =>
        row.purchase_order_item_id === itemId ? { ...row, quantity_received_now: clamped } : row
      )
    );
  };

  const lineTotal = (item) => qtyFor(item.id) * Number(item.unit_cost);
  const receiptTotal = order.items.reduce((s, item) => s + lineTotal(item), 0);
  const anyShort = order.items.some((item) => {
    const remaining = remainingFor(item);
    return remaining > 0 && qtyFor(item.id) < remaining;
  });

  const submit = (e) => {
    e.preventDefault();
    form.post(route("procurement.goods-receipts.store", order.id), {
      preserveScroll: true,
      onSuccess: () => flashModal.toast(`Receipt recorded for ${order.po_number}`),
      onError: () => flashModal.toast("Couldn't record receipt", "error"),
    });
  };

  return (
    <form onSubmit={submit}>
      <div className="grc-manifest-head">
        <div>
          <div className="grc-manifest-kicker">
            <ClipboardList size={12} />
            Receiving manifest
          </div>
          <div className="grc-manifest-po">{order.po_number}</div>
          <div className="grc-manifest-supplier">{order.supplier_name}</div>
        </div>
        <div className="grc-manifest-count">
          <div className="grc-manifest-count-label">Line items</div>
          <div className="grc-manifest-count-value">{order.items.length}</div>
        </div>
      </div>

      <div className="grc-body">
        <table className="grc-items-table">
          <thead>
            <tr>
              <th>Part</th>
              <th className="grc-num">Ordered</th>
              <th className="grc-num">Received</th>
              <th className="grc-num">Remaining</th>
              <th className="grc-num">Receiving now</th>
              <th className="grc-num">Line total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => {
              const remaining = remainingFor(item);
              const qty = qtyFor(item.id);
              const short = remaining > 0 && qty < remaining;
              return (
                <tr key={item.id}>
                  <td>
                    <div className="grc-part-name">{item.part_name}</div>
                    <div className="grc-part-sku">{item.sku}</div>
                  </td>
                  <td className="grc-num">{item.quantity_ordered}</td>
                  <td className="grc-num">{item.quantity_received}</td>
                  <td className="grc-num">{remaining}</td>
                  <td className="grc-num">
                    {remaining > 0 ? (
                      <input
                        type="number"
                        min={0}
                        max={remaining}
                        value={qty}
                        onChange={(e) => setQty(item.id, e.target.value, remaining)}
                        className={`grc-qty-input ${short ? "is-short" : ""}`}
                      />
                    ) : (
                      <span className="grc-complete-tag">
                        <CheckCircle2 size={13} />
                        Complete
                      </span>
                    )}
                  </td>
                  <td className="grc-num">{peso(lineTotal(item))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {anyShort && (
          <div className="grc-warning">
            <AlertTriangle size={15} />
            <span>
              One or more items are being received short of the remaining quantity. This order will
              stay <b>partially received</b> until the rest arrives.
            </span>
          </div>
        )}

        <div className="grc-field">
          <label>
            <StickyNote size={13} />
            Receiving notes
          </label>
          <textarea
            rows={2}
            className="grc-textarea"
            placeholder="Condition of delivery, discrepancies, courier reference…"
            value={form.data.notes}
            onChange={(e) => form.setData("notes", e.target.value)}
          />
          {form.errors.notes && <p className="grc-error">{form.errors.notes}</p>}
          {form.errors.items && <p className="grc-error">{form.errors.items}</p>}
        </div>

        <div className="grc-footer">
          <div className="grc-footer-note">
            <Package size={14} />
            Stock updates automatically once received
          </div>
          <div className="grc-footer-totals">
            <div>
              <div className="grc-total-label">Receipt value</div>
              <div className="grc-total-value">{peso(receiptTotal)}</div>
            </div>
            <button type="submit" disabled={form.processing || receiptTotal === 0} className="grc-btn-primary">
              <Truck size={15} />
              Confirm receipt
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

GoodsReceipt.layout = (page) => <AdminLayout children={page} />;

export default GoodsReceipt;