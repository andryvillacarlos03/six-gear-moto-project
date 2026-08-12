import React, { useEffect, useMemo, useRef, useState } from "react";
import { Head, router, useForm } from "@inertiajs/react";
import {
  Search,
  Plus,
  X,
  Trash2,
  Info,
  Building2,
  CalendarClock,
  FileText,
  Package,
  ChevronRight,
  ChevronLeft,
  Calendar as CalendarIcon,
  Mail,
  Ban,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";
import { flashModal } from "@/tools/tools";

// ---------------------------------------------------------------------
// PURCHASE ORDER CREATION
//
// Props come from ProcurementAndSupplierManagementServices::
// purchase_order_creation_service():
//   suppliers        [{ id, name }]                         — active only
//   variants          [{ id, part, sku, supplierId, costPrice }]
//   purchaseOrders   [{ id, poNumber, supplierId, status, orderDate,
//                        expectedDate, notes, items: [{ id, variantId,
//                        quantityOrdered, quantityReceived, unitCost }] }]
//
// Left panel is the PO list, right panel switches between:
//   - "detail": read-only view of a selected existing PO, its line
//     items, and receiving progress (quantityReceived vs quantityOrdered).
//     Orders that have actually been placed (status !== draft/cancelled)
//     get a "Send to supplier" action that hits
//     purchase-orders.send — see purchase_order_send_email_service.
//     Draft/ordered orders (nothing received yet) get a "Cancel order"
//     action that hits purchase-orders.cancel — see
//     purchase_order_cancel_service. Once anything's been received,
//     cancelling is blocked server-side since there's real stock on the
//     shelf tied to this PO.
//   - "create": pick a supplier, add line items by searching part
//     variants, set quantity/unit cost per line, then either
//     "Save as draft" or "Place order" — posts to purchase-orders.store.
//
// Receiving deliveries (bumping quantityReceived) is a separate flow,
// not part of this page — see the note in the detail panel.
// ---------------------------------------------------------------------

const STATUS_META = {
  draft: { label: "Draft", tone: "neutral" },
  ordered: { label: "Ordered", tone: "blue" },
  partially_received: { label: "Partially received", tone: "amber" },
  received: { label: "Received", tone: "green" },
  cancelled: { label: "Cancelled", tone: "red" },
};

const peso = (n) => `₱${Number(n || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "—";

function supplierName(suppliers, id) {
  return suppliers.find((s) => s.id === id)?.name ?? "Unknown supplier";
}
function variantById(variants, id) {
  return variants.find((v) => v.id === id);
}
function poTotal(po) {
  return po.items.reduce((sum, i) => sum + i.quantityOrdered * i.unitCost, 0);
}
function poIsFullyReceived(po) {
  return po.items.length > 0 && po.items.every((i) => i.quantityReceived >= i.quantityOrdered);
}

function StatusBadge({ status }) {
  const meta = STATUS_META[status] ?? STATUS_META.draft;
  return <span className={`poc-badge poc-badge-${meta.tone}`}>{meta.label}</span>;
}

// --- List panel ---------------------------------------------------------

function PoList({ orders, suppliers, selectedId, onSelect, statusFilter, setStatusFilter, search, setSearch }) {
  return (
    <div className="poc-panel">
      <Head title="Purchase Order Creation"/>
      <div className="poc-panel-head">
        <div className="poc-search">
          <Search size={14} />
          <input placeholder="Search PO # or supplier…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="poc-filter-row">
          {["all", "draft", "ordered", "partially_received", "received", "cancelled"].map((key) => (
            <button
              key={key}
              type="button"
              className={`poc-filter-chip${statusFilter === key ? " is-active" : ""}`}
              onClick={() => setStatusFilter(key)}
            >
              {key === "all" ? "All" : STATUS_META[key].label}
            </button>
          ))}
        </div>
      </div>
      <div className="poc-list">
        {orders.length === 0 ? (
          <div className="poc-empty">No purchase orders match your filters.</div>
        ) : (
          orders.map((po) => {
            const total = poTotal(po);
            const received = po.items.reduce((s, i) => s + i.quantityReceived, 0);
            const ordered = po.items.reduce((s, i) => s + i.quantityOrdered, 0);
            return (
              <div
                key={po.id}
                className={`poc-row${selectedId === po.id ? " is-selected" : ""}`}
                onClick={() => onSelect(po.id)}
              >
                <div className="poc-row-main">
                  <div className="poc-row-top">
                    <span className="poc-row-po">{po.poNumber}</span>
                    <StatusBadge status={po.status} />
                  </div>
                  <div className="poc-row-supplier">{supplierName(suppliers, po.supplierId)}</div>
                  <div className="poc-row-meta">
                    {po.items.length} item{po.items.length === 1 ? "" : "s"} · {ordered} units ordered
                    {po.status !== "draft" && po.status !== "cancelled" ? ` · ${received}/${ordered} received` : ""}
                  </div>
                </div>
                <div className="poc-row-side">
                  <span className="poc-row-total">{peso(total)}</span>
                  <span className="poc-row-date">{fmtDate(po.expectedDate)}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// --- Detail (existing PO, read-only + send/cancel actions) -----------------------

function PoDetail({ po, suppliers, variants, isSending, onSendEmail, isCancelling, onCancel }) {
  const total = poTotal(po);
  const fullyReceived = poIsFullyReceived(po);
  const canSend = po.status !== "draft" && po.status !== "cancelled";
  const canCancel = po.status === "draft" || po.status === "ordered";

  return (
    <div className="poc-panel">
      <div className="poc-detail-head">
        <div>
          <div className="poc-detail-po-row">
            <span className="poc-detail-po">{po.poNumber}</span>
            <StatusBadge status={po.status} />
          </div>
          <div className="poc-detail-supplier">
            <Building2 size={13} /> {supplierName(suppliers, po.supplierId)}
          </div>
        </div>
        <div className="poc-detail-total-block">
          <div className="poc-detail-total">
            <span className="poc-detail-total-label">Total amount</span>
            <span className="poc-detail-total-value">{peso(total)}</span>
          </div>
          <div className="poc-detail-actions">
            {canCancel && (
              <button
                type="button"
                className="poc-btn-danger-ghost poc-btn-sm"
                onClick={onCancel}
                disabled={isCancelling}
              >
                <Ban size={13} /> {isCancelling ? "Cancelling…" : "Cancel order"}
              </button>
            )}
            {canSend && (
              <button type="button" className="poc-btn-secondary poc-btn-sm" onClick={onSendEmail} disabled={isSending}>
                <Mail size={13} /> {isSending ? "Sending…" : "Send to supplier"}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="poc-detail-meta-grid">
        <div className="poc-detail-meta-item">
          <span className="poc-detail-meta-label">Order date</span>
          <span className="poc-detail-meta-value">{fmtDate(po.orderDate)}</span>
        </div>
        <div className="poc-detail-meta-item">
          <span className="poc-detail-meta-label">Expected date</span>
          <span className="poc-detail-meta-value">
            <CalendarClock size={12} /> {fmtDate(po.expectedDate)}
          </span>
        </div>
        <div className="poc-detail-meta-item">
          <span className="poc-detail-meta-label">Receiving</span>
          <span className={`poc-detail-meta-value${fullyReceived ? " is-good" : ""}`}>
            {po.status === "cancelled" ? "Cancelled" : fullyReceived ? "Fully received" : "In progress"}
          </span>
        </div>
      </div>

      {po.notes && (
        <div className="poc-detail-notes">
          <FileText size={13} />
          <span>{po.notes}</span>
        </div>
      )}

      <div className="poc-detail-items">
        <div className="poc-detail-items-title">Line items</div>
        <table className="poc-items-table">
          <thead>
            <tr>
              <th>Part</th>
              <th className="num">Ordered</th>
              <th className="num">Received</th>
              <th className="num">Unit cost</th>
              <th className="num">Line total</th>
            </tr>
          </thead>
          <tbody>
            {po.items.map((item) => {
              const v = variantById(variants, item.variantId);
              const pct = Math.min(100, Math.round((item.quantityReceived / item.quantityOrdered) * 100));
              return (
                <tr key={item.id}>
                  <td>
                    <div className="poc-item-name">{v?.part ?? "(variant removed)"}</div>
                    <div className="poc-item-sku">{v?.sku}</div>
                  </td>
                  <td className="num">{item.quantityOrdered}</td>
                  <td className="num">
                    <div className="poc-received-cell">
                      <span>{item.quantityReceived}</span>
                      <div className="poc-progress-track">
                        <div
                          className={`poc-progress-fill${pct >= 100 ? " is-complete" : ""}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="num">{peso(item.unitCost)}</td>
                  <td className="num poc-item-line-total">{peso(item.quantityOrdered * item.unitCost)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {po.status === "ordered" || po.status === "partially_received" ? (
        <div className="poc-explainer">
          <Info size={14} />
          <span>
            Receiving deliveries against this PO (updating <b>quantity received</b> and posting the matching{" "}
            <b>purchase receipt</b> stock adjustment) is a separate "Receive delivery" flow — not part of this
            creation page.
          </span>
        </div>
      ) : null}

      {po.status === "draft" || po.status === "ordered" ? (
        <div className="poc-explainer">
          <Info size={14} />
          <span>
            <b>Cancel order</b> is only available before anything's been received — once a delivery comes in against
            this PO, it can no longer be cancelled outright.
          </span>
        </div>
      ) : null}
    </div>
  );
}

// --- Create panel ---------------------------------------------------------

function PoCreate({ suppliers, variants, onCancel, onCreated }) {
  const form = useForm({
    supplier_id: "",
    expected_date: "",
    notes: "",
    place_order: false,
    items: [], // { variant_id, quantity_ordered, unit_cost }
  });

  const [variantSearch, setVariantSearch] = useState("");
  const [showOptions, setShowOptions] = useState(false);

  const availableVariants = useMemo(() => {
    const q = variantSearch.trim().toLowerCase();
    return variants.filter((v) => {
      if (form.data.items.some((i) => i.variant_id === v.id)) return false;
      if (form.data.supplier_id && v.supplierId !== form.data.supplier_id) return false;
      if (q && !(v.part.toLowerCase().includes(q) || v.sku.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [variantSearch, form.data.items, form.data.supplier_id, variants]);

  const addItem = (variant) => {
    form.setData("items", [
      ...form.data.items,
      { variant_id: variant.id, quantity_ordered: 1, unit_cost: variant.costPrice },
    ]);
    setVariantSearch("");
    setShowOptions(false);
  };

  const updateItem = (variantId, field, value) => {
    form.setData(
      "items",
      form.data.items.map((i) => (i.variant_id === variantId ? { ...i, [field]: value } : i))
    );
  };

  const removeItem = (variantId) => {
    form.setData("items", form.data.items.filter((i) => i.variant_id !== variantId));
  };

  const total = form.data.items.reduce(
    (s, i) => s + (Number(i.quantity_ordered) || 0) * (Number(i.unit_cost) || 0),
    0
  );
  const canSubmit =
    form.data.supplier_id && form.data.items.length > 0 && form.data.items.every((i) => Number(i.quantity_ordered) > 0);

  const submit = (asOrdered) => {
    if (!canSubmit) {
      alert("Select a supplier and add at least one line item with a valid quantity.");
      return;
    }
    form.transform((data) => ({ ...data, place_order: asOrdered }));
    form.post(route("purchase-orders.store"), {
      preserveScroll: true,
      onSuccess: () => {
        flashModal.toast(asOrdered ? "Purchase order placed" : "Draft saved");
        onCreated();
      },
    });
  };

  return (
    <div className="poc-panel">
      <div className="poc-create-head">
        <div>
          <div className="poc-create-title">New purchase order</div>
          <div className="poc-create-po-preview">
            PO number <span>(auto-assigned on save)</span>
          </div>
        </div>
        <button type="button" className="poc-icon-btn" onClick={onCancel} aria-label="Cancel">
          <X size={16} />
        </button>
      </div>

      <div className="poc-create-body">
        {form.errors.items && <div className="poc-form-error">{form.errors.items}</div>}

        <div className="poc-create-row">
          <div className="poc-field">
            <label>Supplier</label>
            <select
              className="poc-input"
              value={form.data.supplier_id}
              onChange={(e) => {
                form.setData("supplier_id", e.target.value);
                form.setData("items", []); // items are scoped to a supplier
              }}
            >
              <option value="">Select supplier…</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {form.errors.supplier_id && <p className="poc-field-error">{form.errors.supplier_id}</p>}
          </div>
          <div className="poc-field">
            <label>Expected date</label>
            <input
              type="date"
              className="poc-input"
              value={form.data.expected_date}
              onChange={(e) => form.setData("expected_date", e.target.value)}
            />
            {form.errors.expected_date && <p className="poc-field-error">{form.errors.expected_date}</p>}
          </div>
        </div>

        <div className="poc-field" style={{ position: "relative" }}>
          <label>Add line item</label>
          <input
            className="poc-input"
            placeholder={form.data.supplier_id ? "Search part or SKU…" : "Select a supplier first…"}
            value={variantSearch}
            disabled={!form.data.supplier_id}
            onFocus={() => setShowOptions(true)}
            onChange={(e) => {
              setVariantSearch(e.target.value);
              setShowOptions(true);
            }}
          />
          {showOptions && form.data.supplier_id && (
            <div className="poc-variant-options">
              {availableVariants.length === 0 ? (
                <div className="poc-variant-empty">No more matching variants from this supplier</div>
              ) : (
                availableVariants.map((v) => (
                  <div key={v.id} className="poc-variant-opt" onClick={() => addItem(v)}>
                    <div>
                      <div className="poc-variant-opt-name">{v.part}</div>
                      <div className="poc-variant-opt-sku">{v.sku}</div>
                    </div>
                    <span className="poc-variant-opt-cost">{peso(v.costPrice)}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div className="poc-line-items">
          {form.data.items.length === 0 ? (
            <div className="poc-empty poc-empty-inline">
              <Package size={20} />
              <span>No line items yet — search above to add parts to this order.</span>
            </div>
          ) : (
            <table className="poc-items-table poc-items-table-editable">
              <thead>
                <tr>
                  <th>Part</th>
                  <th className="num">Qty ordered</th>
                  <th className="num">Unit cost</th>
                  <th className="num">Line total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {form.data.items.map((item) => {
                  const v = variantById(variants, item.variant_id);
                  const lineTotal = (Number(item.quantity_ordered) || 0) * (Number(item.unit_cost) || 0);
                  return (
                    <tr key={item.variant_id}>
                      <td>
                        <div className="poc-item-name">{v?.part}</div>
                        <div className="poc-item-sku">{v?.sku}</div>
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          min="1"
                          className="poc-input poc-input-cell"
                          value={item.quantity_ordered}
                          onChange={(e) => updateItem(item.variant_id, "quantity_ordered", e.target.value)}
                        />
                      </td>
                      <td className="num">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className="poc-input poc-input-cell"
                          value={item.unit_cost}
                          onChange={(e) => updateItem(item.variant_id, "unit_cost", e.target.value)}
                        />
                      </td>
                      <td className="num poc-item-line-total">{peso(lineTotal)}</td>
                      <td>
                        <button type="button" className="poc-icon-btn" onClick={() => removeItem(item.variant_id)}>
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} className="poc-total-label">
                    Total amount
                  </td>
                  <td className="num poc-total-value">{peso(total)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>

        <div className="poc-field">
          <label>Notes</label>
          <textarea
            className="poc-input poc-textarea"
            placeholder="Optional — delivery instructions, pricing agreements, urgency, etc."
            value={form.data.notes}
            onChange={(e) => form.setData("notes", e.target.value)}
          />
          {form.errors.notes && <p className="poc-field-error">{form.errors.notes}</p>}
        </div>

        <div className="poc-explainer">
          <Info size={14} />
          <span>
            <b>Save as draft</b> keeps this editable with no order date set. <b>Place order</b> locks in today as the
            order date and moves status to <b>Ordered</b> — do this once you've actually sent the order to the
            supplier.
          </span>
        </div>

        <div className="poc-form-actions">
          <button type="button" className="poc-btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="poc-btn-secondary"
            onClick={() => submit(false)}
            disabled={!canSubmit || form.processing}
          >
            Save as draft
          </button>
          <button
            type="button"
            className="poc-btn-primary"
            onClick={() => submit(true)}
            disabled={!canSubmit || form.processing}
          >
            Place order <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Page ---------------------------------------------------------

export default function PurchaseOrderCreation({ suppliers = [], variants = [], purchaseOrders = [] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(purchaseOrders[0]?.id ?? null);
  const [mode, setMode] = useState("detail"); // "detail" | "create"
  const [sendingId, setSendingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchaseOrders.filter((po) => {
      if (statusFilter !== "all" && po.status !== statusFilter) return false;
      if (
        q &&
        !(po.poNumber.toLowerCase().includes(q) || supplierName(suppliers, po.supplierId).toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [search, statusFilter, purchaseOrders, suppliers]);

  const selected = purchaseOrders.find((po) => po.id === selectedId);

  const openCreate = () => setMode("create");
  const selectPo = (id) => {
    setSelectedId(id);
    setMode("detail");
  };
  const afterCreate = () => {
    setMode("detail");
    // Newly created PO becomes visible once Inertia's redirect-back
    // reloads purchaseOrders — router.reload keeps it in sync without
    // a full page refresh in case the create POST didn't already do it.
    router.reload({ only: ["purchaseOrders"] });
  };

  const sendEmail = (poId) => {
    setSendingId(poId);
    router.post(
      route("purchase-orders.send", poId),
      {},
      {
        preserveScroll: true,
        onSuccess: () => flashModal.toast("Purchase order emailed to the supplier"),
        onError: (errors) =>
          flashModal.alert({
            title: "Couldn't send email",
            message: Object.values(errors)[0] || "Something went wrong sending this purchase order.",
          }),
        onFinish: () => setSendingId(null),
      }
    );
  };

  const cancelOrder = (po) => {
    if (!window.confirm(`Cancel purchase order ${po.poNumber}? This can't be undone.`)) return;

    setCancellingId(po.id);
    router.patch(
      route("purchase-orders.cancel", po.id),
      {},
      {
        preserveScroll: true,
        onSuccess: () => flashModal.toast(`${po.poNumber} cancelled`),
        onError: (errors) =>
          flashModal.alert({
            title: "Couldn't cancel",
            message: Object.values(errors)[0] || "Something went wrong cancelling this purchase order.",
          }),
        onFinish: () => setCancellingId(null),
      }
    );
  };

  const draftCount = purchaseOrders.filter((po) => po.status === "draft").length;
  const awaitingCount = purchaseOrders.filter((po) => po.status === "ordered" || po.status === "partially_received").length;
  const openValue = purchaseOrders
    .filter((po) => po.status === "ordered" || po.status === "partially_received")
    .reduce((s, po) => s + poTotal(po), 0);

  return (
    <div className="poc-root">
      <style>{`
        .poc-root {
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
          --green: #5dcaa5;
          --blue: #6b9bd1;
          font-family: 'Inter', sans-serif;
          background: var(--bg);
          color: var(--text);
          min-height: 100vh;
          box-sizing: border-box;
          padding: 28px 32px 60px;
        }
        .poc-root * { box-sizing: border-box; }

        .poc-header { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
        .poc-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .poc-title { font-family: 'Oswald', sans-serif; font-weight: 600; font-size: 24px; text-transform: uppercase; letter-spacing: 0.02em; }
        .poc-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }

        .poc-btn-primary {
          display: inline-flex; align-items: center; gap: 7px; background: var(--amber); color: #201803; border: none;
          font-weight: 600; font-size: 12.5px; padding: 0 16px; height: 40px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .poc-btn-primary:hover:not(:disabled) { filter: brightness(1.06); }
        .poc-btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
        .poc-btn-secondary {
          display: inline-flex; align-items: center; gap: 7px; background: var(--surface-raised); color: var(--text); border: 1px solid var(--border);
          font-weight: 600; font-size: 12.5px; padding: 0 16px; height: 40px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .poc-btn-secondary:hover:not(:disabled) { border-color: var(--amber-dim); }
        .poc-btn-secondary:disabled { opacity: 0.4; cursor: not-allowed; }
        .poc-btn-sm { height: 32px; padding: 0 12px; font-size: 11.5px; }
        .poc-btn-ghost {
          background: transparent; border: 1px solid var(--border); color: var(--text-muted); font-size: 12.5px;
          padding: 0 14px; height: 40px; cursor: pointer; border-radius: 6px; font-family: 'Inter', sans-serif;
        }
        .poc-btn-ghost:hover { color: var(--text); border-color: var(--amber-dim); }
        .poc-btn-danger-ghost {
          display: inline-flex; align-items: center; gap: 7px; background: transparent; color: var(--rust);
          border: 1px solid rgba(196,85,44,0.4); font-weight: 600; font-size: 12.5px; padding: 0 16px; height: 40px;
          border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .poc-btn-danger-ghost:hover:not(:disabled) { background: rgba(196,85,44,0.1); }
        .poc-btn-danger-ghost:disabled { opacity: 0.4; cursor: not-allowed; }

        .poc-icon-btn { background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 6px; border-radius: 5px; display: inline-flex; }
        .poc-icon-btn:hover { color: var(--text); background: var(--surface); }

        .poc-kpi-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
        .poc-kpi { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; position: relative; overflow: hidden; }
        .poc-kpi::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--kpi-accent, var(--amber)); }
        .poc-kpi-label { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-bottom: 8px; font-weight: 600; }
        .poc-kpi-value { font-family: 'JetBrains Mono', monospace; font-size: 22px; font-weight: 700; }

        .poc-layout { display: grid; grid-template-columns: 380px 1fr; gap: 16px; align-items: start; }
        @media (max-width: 1050px) { .poc-layout { grid-template-columns: 1fr; } }

        .poc-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }

        /* --- list --- */
        .poc-panel-head { padding: 14px 16px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
        .poc-search { display: flex; align-items: center; gap: 8px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 0 10px; height: 36px; }
        .poc-search svg { color: var(--text-muted); flex-shrink: 0; }
        .poc-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 13px; font-family: 'Inter', sans-serif; }
        .poc-filter-row { display: flex; gap: 6px; flex-wrap: wrap; }
        .poc-filter-chip { font-size: 11px; padding: 0 10px; height: 28px; border-radius: 6px; border: 1px solid var(--border); background: transparent; color: var(--text-muted); cursor: pointer; font-family: 'Inter', sans-serif; white-space: nowrap; }
        .poc-filter-chip.is-active { color: var(--text); border-color: var(--amber-dim); background: var(--surface-raised); }

        .poc-list { max-height: 620px; overflow-y: auto; }
        .poc-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 12px 16px; border-bottom: 1px solid var(--border); cursor: pointer; }
        .poc-row:hover { background: var(--surface-raised); }
        .poc-row.is-selected { background: var(--surface-raised); box-shadow: inset 2px 0 0 var(--amber); }
        .poc-row-main { min-width: 0; }
        .poc-row-top { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
        .poc-row-po { font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; }
        .poc-row-supplier { font-size: 12.5px; font-weight: 500; }
        .poc-row-meta { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
        .poc-row-side { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex-shrink: 0; }
        .poc-row-total { font-family: 'JetBrains Mono', monospace; font-size: 12.5px; font-weight: 700; }
        .poc-row-date { font-size: 10.5px; color: var(--text-muted); }

        .poc-empty { padding: 40px 16px; text-align: center; color: var(--text-muted); font-size: 12.5px; }
        .poc-empty-inline { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 30px 16px; }

        .poc-badge { font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 20px; white-space: nowrap; text-transform: uppercase; letter-spacing: 0.02em; }
        .poc-badge-neutral { background: var(--surface-sunken); color: var(--text-muted); border: 1px solid var(--border); }
        .poc-badge-blue { background: rgba(107,155,209,0.14); color: var(--blue); }
        .poc-badge-amber { background: rgba(226,163,54,0.14); color: var(--amber); }
        .poc-badge-green { background: rgba(93,202,165,0.14); color: var(--green); }
        .poc-badge-red { background: rgba(196,85,44,0.14); color: var(--rust); }

        /* --- detail --- */
        .poc-detail-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 18px 20px; border-bottom: 1px solid var(--border); gap: 16px; flex-wrap: wrap; }
        .poc-detail-po-row { display: flex; align-items: center; gap: 10px; }
        .poc-detail-po { font-family: 'JetBrains Mono', monospace; font-size: 15px; font-weight: 700; }
        .poc-detail-supplier { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-muted); margin-top: 6px; }
        .poc-detail-total-block { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
        .poc-detail-total { text-align: right; }
        .poc-detail-total-label { display: block; font-size: 10.5px; text-transform: uppercase; color: var(--text-muted); margin-bottom: 4px; }
        .poc-detail-total-value { font-family: 'JetBrains Mono', monospace; font-size: 19px; font-weight: 700; color: var(--amber); }
        .poc-detail-actions { display: flex; gap: 8px; }

        .poc-detail-meta-grid { display: grid; grid-template-columns: repeat(3, 1fr); border-bottom: 1px solid var(--border); }
        .poc-detail-meta-item { padding: 12px 20px; border-right: 1px solid var(--border); display: flex; flex-direction: column; gap: 4px; }
        .poc-detail-meta-item:last-child { border-right: none; }
        .poc-detail-meta-label { font-size: 10.5px; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.03em; }
        .poc-detail-meta-value { font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 5px; }
        .poc-detail-meta-value.is-good { color: var(--green); }

        .poc-detail-notes { display: flex; gap: 8px; align-items: flex-start; padding: 12px 20px; border-bottom: 1px solid var(--border); font-size: 12.5px; color: var(--text-muted); }
        .poc-detail-notes svg { flex-shrink: 0; margin-top: 2px; }

        .poc-detail-items { padding: 16px 20px; }
        .poc-detail-items-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); font-weight: 600; margin-bottom: 10px; }

        .poc-items-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .poc-items-table th { text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--text-muted); font-weight: 600; padding: 0 10px 8px; border-bottom: 1px solid var(--border); }
        .poc-items-table th.num, .poc-items-table td.num { text-align: right; }
        .poc-items-table td { padding: 10px; border-bottom: 1px solid var(--border); vertical-align: middle; }
        .poc-items-table tr:last-child td { border-bottom: none; }
        .poc-item-name { font-weight: 500; }
        .poc-item-sku { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; color: var(--text-muted); margin-top: 2px; }
        .poc-item-line-total { font-family: 'JetBrains Mono', monospace; font-weight: 700; }

        .poc-received-cell { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
        .poc-progress-track { width: 70px; height: 4px; border-radius: 2px; background: var(--surface-sunken); overflow: hidden; }
        .poc-progress-fill { height: 100%; background: var(--amber); }
        .poc-progress-fill.is-complete { background: var(--green); }

        .poc-explainer {
          display: flex; align-items: flex-start; gap: 9px; background: rgba(226,163,54,0.08); border: 1px solid rgba(226,163,54,0.22);
          color: var(--text-muted); border-radius: 8px; padding: 10px 13px; font-size: 12px; line-height: 1.5; margin: 14px 20px 0;
        }
        .poc-explainer svg { flex-shrink: 0; margin-top: 1px; color: var(--amber); }
        .poc-explainer b { color: var(--text); }

        .poc-form-error {
          background: rgba(196,85,44,0.1); border: 1px solid rgba(196,85,44,0.3); color: var(--rust);
          border-radius: 6px; padding: 9px 12px; font-size: 12.5px;
        }
        .poc-field-error { margin-top: 5px; font-size: 11.5px; color: var(--rust); }

        /* --- create --- */
        .poc-create-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 18px 20px; border-bottom: 1px solid var(--border); }
        .poc-create-title { font-size: 15px; font-weight: 700; }
        .poc-create-po-preview { font-family: 'JetBrains Mono', monospace; font-size: 11.5px; color: var(--text-muted); margin-top: 6px; }
        .poc-create-po-preview span { font-family: 'Inter', sans-serif; }

        .poc-create-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 16px; }
        .poc-create-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        @media (max-width: 600px) { .poc-create-row { grid-template-columns: 1fr; } }

        .poc-field label { display: block; font-size: 12px; color: var(--text-muted); margin-bottom: 5px; }
        .poc-input { width: 100%; height: 38px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; color: var(--text); font-size: 13px; padding: 0 10px; font-family: 'Inter', sans-serif; }
        .poc-input:focus { outline: none; border-color: var(--amber-dim); }
        .poc-input:disabled { opacity: 0.5; cursor: not-allowed; }
        .poc-textarea { height: auto; padding: 9px 10px; resize: vertical; min-height: 64px; font-family: 'Inter', sans-serif; }
        .poc-input-cell { height: 32px; text-align: right; width: 90px; }

        .poc-variant-options { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 20; margin-top: 0; border: 1px solid var(--border); border-radius: 6px; background: var(--surface-raised); max-height: 200px; overflow-y: auto; box-shadow: 0 10px 24px rgba(0,0,0,0.35); }
        .poc-variant-empty { padding: 12px; font-size: 12px; color: var(--text-muted); }
        .poc-variant-opt { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; cursor: pointer; font-size: 12.5px; border-bottom: 1px solid var(--border); }
        .poc-variant-opt:last-child { border-bottom: none; }
        .poc-variant-opt:hover { background: var(--surface); }
        .poc-variant-opt-name { font-weight: 500; }
        .poc-variant-opt-sku { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; color: var(--text-muted); margin-top: 2px; }
        .poc-variant-opt-cost { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: var(--text-muted); flex-shrink: 0; margin-left: 12px; }

        .poc-line-items { border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
        .poc-items-table-editable th, .poc-items-table-editable td { padding: 8px 10px; }
        .poc-total-label { text-align: right; font-size: 11.5px; color: var(--text-muted); font-weight: 600; padding-top: 12px; }
        .poc-total-value { font-family: 'JetBrains Mono', monospace; font-size: 15px; font-weight: 700; color: var(--amber); padding-top: 12px; }

        .poc-required { color: var(--rust); }
        .poc-form-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }

        @media (max-width: 900px) {
          .poc-kpi-row { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="poc-header">
        <div>
          <div className="poc-eyebrow">PROCUREMENT · PURCHASE ORDERS</div>
          <div className="poc-title">Purchase order creation</div>
          <div className="poc-subtitle">{purchaseOrders.length} purchase orders on record</div>
        </div>
        <button type="button" className="poc-btn-primary" onClick={openCreate}>
          <Plus size={14} /> New purchase order
        </button>
      </div>

      <div className="poc-kpi-row">
        <div className="poc-kpi" style={{ "--kpi-accent": "#8f979b" }}>
          <div className="poc-kpi-label">Draft orders</div>
          <div className="poc-kpi-value">{draftCount}</div>
        </div>
        <div className="poc-kpi" style={{ "--kpi-accent": "#6b9bd1" }}>
          <div className="poc-kpi-label">Awaiting delivery</div>
          <div className="poc-kpi-value">{awaitingCount}</div>
        </div>
        <div className="poc-kpi" style={{ "--kpi-accent": "#e2a336" }}>
          <div className="poc-kpi-label">Open PO value</div>
          <div className="poc-kpi-value">{peso(openValue)}</div>
        </div>
      </div>

      <div className="poc-layout">
        <PoList
          orders={filtered}
          suppliers={suppliers}
          selectedId={mode === "detail" ? selectedId : null}
          onSelect={selectPo}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          search={search}
          setSearch={setSearch}
        />

        {mode === "create" ? (
          <PoCreate suppliers={suppliers} variants={variants} onCancel={() => setMode("detail")} onCreated={afterCreate} />
        ) : selected ? (
          <PoDetail
            po={selected}
            suppliers={suppliers}
            variants={variants}
            isSending={sendingId === selected.id}
            onSendEmail={() => sendEmail(selected.id)}
            isCancelling={cancellingId === selected.id}
            onCancel={() => cancelOrder(selected)}
          />
        ) : (
          <div className="poc-panel">
            <div className="poc-empty">
              {purchaseOrders.length === 0
                ? "No purchase orders yet — create one to get started."
                : "Select a purchase order to see its details."}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

PurchaseOrderCreation.layout = (page) => <AdminLayout children={page} />;