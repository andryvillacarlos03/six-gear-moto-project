import React, { useEffect, useMemo, useState } from "react";
import { Head, router, usePage } from "@inertiajs/react";
import {
  Search,
  Plus,
  X,
  Undo2,
  Building2,
  CalendarClock,
  StickyNote,
  PackageX,
  Wallet,
  Clock,
  Truck as TruckIcon,
  CheckCircle2,
  Ban,
  ChevronRight,
  ShieldCheck,
  XCircle,
  PackageCheck,
  Mail,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// RETURN TO VENDOR
//
// `returns` and `receivable_stock` come from the server (Inertia props,
// snake_case — matches the shape the other procurement pages already use).
// Reuses the same dark/amber theme as SupplierDirectory and GoodsReceipt.
// ---------------------------------------------------------------------

const REASONS = [
  { key: "defective", label: "Defective" },
  { key: "wrong_item", label: "Wrong item shipped" },
  { key: "damaged_in_transit", label: "Damaged in transit" },
  { key: "excess_stock", label: "Excess / overstock" },
];

const STATUS_META = {
  draft: { label: "Draft", tone: "muted" },
  pending_approval: { label: "Pending approval", tone: "pending" },
  shipped: { label: "Shipped to vendor", tone: "partial" },
  completed: { label: "Completed", tone: "complete" },
  rejected: { label: "Rejected", tone: "danger" },
};

const peso = (n) => `₱${Number(n ?? 0).toLocaleString("en-PH")}`;

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })
    : "—";

const reasonLabel = (key) => REASONS.find((r) => r.key === key)?.label ?? key;

const returnTotal = (rtv) => rtv.items.reduce((s, i) => s + i.qty_returned * i.unit_cost, 0);

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="rtv-stat">
      <div className={`rtv-stat-icon ${tone ?? ""}`}>
        <Icon size={15} />
      </div>
      <div>
        <div className="rtv-stat-value">{value}</div>
        <div className="rtv-stat-label">{label}</div>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const meta = STATUS_META[status] ?? { label: status, tone: "muted" };
  return <span className={`rtv-pill rtv-pill-${meta.tone}`}>{meta.label}</span>;
}

function Modal({ title, onClose, children }) {
  return (
    <div className="rtv-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="rtv-modal">
        <div className="rtv-modal-head">
          <span>{title}</span>
          <button type="button" onClick={onClose} className="rtv-icon-btn" aria-label="Close">
            <X size={15} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function RejectReasonForm({ onCancel, onConfirm, submitting }) {
  const [reason, setReason] = useState("");

  return (
    <div className="rtv-reject-form">
      <label className="rtv-reject-label">Reason (optional, goes on the record)</label>
      <textarea
        rows={2}
        className="rtv-textarea"
        placeholder="Why is this return being rejected?"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <div className="rtv-reject-actions">
        <button type="button" className="rtv-btn-ghost" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button
          type="button"
          className="rtv-btn-danger"
          onClick={() => onConfirm(reason)}
          disabled={submitting}
        >
          <XCircle size={14} />
          {submitting ? "Rejecting…" : "Confirm rejection"}
        </button>
      </div>
    </div>
  );
}

// --- New Return form ---------------------------------------------------

function NewReturnForm({ receivableStock, onDone }) {
  const [rows, setRows] = useState(
    receivableStock.map((s) => ({ ...s, checked: false, qty: 1, reason: REASONS[0].key }))
  );
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const toggle = (id) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, checked: !r.checked } : r)));

  const setQty = (id, val, max) =>
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, qty: Math.max(1, Math.min(max, Number(val) || 1)) } : r))
    );

  const setReason = (id, val) => setRows((prev) => prev.map((r) => (r.id === id ? { ...r, reason: val } : r)));

  const selected = rows.filter((r) => r.checked);
  const total = selected.reduce((s, r) => s + r.qty * r.unit_cost, 0);

  const submit = (e) => {
    e.preventDefault();
    if (selected.length === 0 || submitting) return;

    setSubmitting(true);
    setErrors({});

    router.post(
      route("procurement.return-vendor.store"),
      {
        items: selected.map((r) => ({
          part_variant_id: r.id,
          quantity: r.qty,
          reason: r.reason,
        })),
        notes: notes || null,
      },
      {
        preserveScroll: true,
        onSuccess: () => onDone(),
        onError: (errs) => setErrors(errs),
        onFinish: () => setSubmitting(false),
      }
    );
  };

  const errorList = Object.values(errors);

  return (
    <form onSubmit={submit} className="rtv-form">
      <div className="rtv-form-hint">
        Pick items from recently received stock to send back to the vendor.
      </div>

      {errorList.length > 0 && (
        <div className="rtv-form-errors">
          {errorList.map((msg, idx) => (
            <div key={idx}>{msg}</div>
          ))}
        </div>
      )}

      <div className="rtv-pick-list">
        {rows.length === 0 ? (
          <div className="rtv-empty">
            <PackageX size={20} />
            <div className="rtv-empty-title">No stock available to return</div>
            <div className="rtv-empty-sub">Nothing currently on hand can be sent back to a vendor.</div>
          </div>
        ) : (
          rows.map((row) => (
            <label key={row.id} className={`rtv-pick-row ${row.checked ? "is-checked" : ""}`}>
              <input type="checkbox" checked={row.checked} onChange={() => toggle(row.id)} />
              <div className="rtv-pick-main">
                <div className="rtv-pick-name">{row.part_name}</div>
                <div className="rtv-pick-meta">
                  <span className="rtv-pick-sku">{row.sku}</span> · {row.supplier_name} · {row.available} on hand
                </div>
              </div>
              {row.checked && (
                <div className="rtv-pick-controls">
                  <input
                    type="number"
                    min={1}
                    max={row.available}
                    value={row.qty}
                    onChange={(e) => setQty(row.id, e.target.value, row.available)}
                    className="rtv-qty-input"
                    onClick={(e) => e.preventDefault()}
                  />
                  <select
                    value={row.reason}
                    onChange={(e) => setReason(row.id, e.target.value)}
                    className="rtv-reason-select"
                    onClick={(e) => e.preventDefault()}
                  >
                    {REASONS.map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </label>
          ))
        )}
      </div>

      <div className="rtv-field">
        <label>
          <StickyNote size={13} />
          Notes for the vendor
        </label>
        <textarea
          rows={2}
          className="rtv-textarea"
          placeholder="Describe the issue, reference RMA #, etc."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <div className="rtv-form-footer">
        <div className="rtv-form-total">
          <span className="rtv-total-label">Return value</span>
          <span className="rtv-total-value">{peso(total)}</span>
        </div>
        <div className="rtv-form-actions">
          <button type="button" onClick={onDone} className="rtv-btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={selected.length === 0 || submitting} className="rtv-btn-primary">
            <Undo2 size={14} />
            {submitting ? "Creating…" : "Create return"}
          </button>
        </div>
      </div>
    </form>
  );
}

// --- Page ---------------------------------------------------------

export default function ReturnToVendor() {
  const { returns = [], receivable_stock: receivableStock = [] } = usePage().props;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(returns[0]?.id ?? null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [actionSubmitting, setActionSubmitting] = useState(false);

  // Keep the selection valid as `returns` changes (e.g. right after
  // creating a new one causes a fresh page load with updated props).
  useEffect(() => {
    if (returns.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!returns.some((r) => r.id === selectedId)) {
      setSelectedId(returns[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returns]);

  useEffect(() => {
    setRejecting(false);
  }, [selectedId]);

  const filtered = useMemo(() => {
    return returns.filter((r) => {
      const q = search.trim().toLowerCase();
      if (q && !(r.rtv_number.toLowerCase().includes(q) || r.supplier_name.toLowerCase().includes(q))) {
        return false;
      }
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [returns, search, statusFilter]);

  const selected = returns.find((r) => r.id === selectedId) ?? filtered[0];

  const approveReturn = () => {
    if (!selected || actionSubmitting) return;
    setActionSubmitting(true);
    router.patch(
      route("procurement.return-vendor.approve", selected.id),
      {},
      { preserveScroll: true, onFinish: () => setActionSubmitting(false) }
    );
  };

  const rejectReturn = (reason) => {
    if (!selected || actionSubmitting) return;
    setActionSubmitting(true);
    router.patch(
      route("procurement.return-vendor.reject", selected.id),
      { reason: reason || null },
      {
        preserveScroll: true,
        onSuccess: () => setRejecting(false),
        onFinish: () => setActionSubmitting(false),
      }
    );
  };

  const completeReturn = () => {
    if (!selected || actionSubmitting) return;
    setActionSubmitting(true);
    router.patch(
      route("procurement.return-vendor.complete", selected.id),
      {},
      { preserveScroll: true, onFinish: () => setActionSubmitting(false) }
    );
  };

  const emailReturn = () => {
    if (!selected || actionSubmitting) return;
    setActionSubmitting(true);
    router.post(
      route("procurement.return-vendor.send", selected.id),
      {},
      { preserveScroll: true, onFinish: () => setActionSubmitting(false) }
    );
  };

  const stats = {
    total: returns.length,
    pending: returns.filter((r) => r.status === "pending_approval").length,
    shipped: returns.filter((r) => r.status === "shipped").length,
    value: returns.reduce((s, r) => s + returnTotal(r), 0),
  };

  return (
    <div className="rtv-root">
      <Head title="Return to Vendor"/>
      <div className="rtv-header">
        <div>
          <div className="rtv-eyebrow">PROCUREMENT / RETURN TO VENDOR</div>
          <h1 className="rtv-title">Return to Vendor</h1>
          <p className="rtv-subtitle">
            <b>{stats.total}</b> returns · <b>{stats.pending}</b> awaiting approval
          </p>
        </div>
        <button type="button" className="rtv-btn-primary" onClick={() => setShowNewForm(true)}>
          <Plus size={14} />
          New return
        </button>
      </div>

      <div className="rtv-stats-row">
        <StatCard icon={Undo2} label="Total returns" value={stats.total} />
        <StatCard icon={Clock} label="Pending approval" value={stats.pending} tone="rtv-tone-warn" />
        <StatCard icon={TruckIcon} label="Shipped to vendor" value={stats.shipped} tone="rtv-tone-sky" />
        <StatCard icon={Wallet} label="Total return value" value={peso(stats.value)} />
      </div>

      <div className="rtv-layout">
        {/* LEFT: searchable return list */}
        <div className="rtv-panel">
          <div className="rtv-panel-head">
            <div className="rtv-search">
              <Search size={14} />
              <input placeholder="Search RTV number or supplier…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="rtv-filter-row">
              {[
                { key: "all", label: "All" },
                { key: "pending_approval", label: "Pending" },
                { key: "shipped", label: "Shipped" },
                { key: "completed", label: "Completed" },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`rtv-filter-chip ${statusFilter === f.key ? "is-active" : ""}`}
                  onClick={() => setStatusFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rtv-list">
            {filtered.length === 0 ? (
              <div className="rtv-empty">
                <Search size={22} />
                <div className="rtv-empty-title">No returns match your filters</div>
                <div className="rtv-empty-sub">Try a different search or status.</div>
              </div>
            ) : (
              filtered.map((rtv) => (
                <div
                  key={rtv.id}
                  className={`rtv-row ${selected?.id === rtv.id ? "is-selected" : ""}`}
                  onClick={() => setSelectedId(rtv.id)}
                >
                  <div className="rtv-row-top">
                    <span className="rtv-row-number">{rtv.rtv_number}</span>
                    <StatusPill status={rtv.status} />
                  </div>
                  <div className="rtv-row-meta">
                    <Building2 size={11} />
                    {rtv.supplier_name}
                  </div>
                  <div className="rtv-row-bottom">
                    <span className="rtv-row-value">{peso(returnTotal(rtv))}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT: selected return detail */}
        <div className="rtv-panel">
          {!selected ? (
            <div className="rtv-empty">
              <Ban size={22} />
              <div className="rtv-empty-title">Select a return</div>
              <div className="rtv-empty-sub">Pick a record on the left to view its details.</div>
            </div>
          ) : (
            <>
              <div className="rtv-detail-head">
                <div>
                  <div className="rtv-detail-kicker">
                    <PackageX size={12} />
                    Return record
                  </div>
                  <div className="rtv-detail-number">{selected.rtv_number}</div>
                  <div className="rtv-detail-supplier">
                    <Building2 size={12} />
                    {selected.supplier_name}
                  </div>
                </div>
                <StatusPill status={selected.status} />
              </div>

              <div className="rtv-detail-meta">
                <div className="rtv-meta-item">
                  <span className="rtv-meta-label">Created</span>
                  <span className="rtv-meta-value">
                    <CalendarClock size={12} />
                    {formatDate(selected.created_at)}
                  </span>
                </div>
                <div className="rtv-meta-item">
                  <span className="rtv-meta-label">Return value</span>
                  <span className="rtv-meta-value">{peso(returnTotal(selected))}</span>
                </div>
              </div>

              <div className="rtv-items-section">
                <div className="rtv-items-title">Items being returned</div>
                <table className="rtv-items-table">
                  <thead>
                    <tr>
                      <th>Part</th>
                      <th>Reason</th>
                      <th className="rtv-num">Qty</th>
                      <th className="rtv-num">Line total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="rtv-part-name">{item.part_name}</div>
                          <div className="rtv-part-sku">{item.sku}</div>
                        </td>
                        <td>
                          <span className="rtv-reason-tag">{reasonLabel(item.reason)}</span>
                        </td>
                        <td className="rtv-num">{item.qty_returned}</td>
                        <td className="rtv-num">{peso(item.qty_returned * item.unit_cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selected.notes && (
                <div className="rtv-notes-block">
                  <div className="rtv-notes-label">
                    <StickyNote size={12} />
                    Notes
                  </div>
                  <div className="rtv-notes-text">{selected.notes}</div>
                </div>
              )}

              <div className="rtv-timeline">
                {["draft", "pending_approval", "shipped", "completed"].map((step, idx, arr) => {
                  const order = ["draft", "pending_approval", "shipped", "completed"];
                  const currentIdx = order.indexOf(selected.status);
                  const isRejected = selected.status === "rejected";
                  const stepIdx = order.indexOf(step);
                  const active = !isRejected && stepIdx <= currentIdx;
                  return (
                    <React.Fragment key={step}>
                      <div className={`rtv-tl-step ${active ? "is-active" : ""}`}>
                        <div className="rtv-tl-dot">{active && <CheckCircle2 size={11} />}</div>
                        <span>{STATUS_META[step].label}</span>
                      </div>
                      {idx < arr.length - 1 && <ChevronRight size={13} className="rtv-tl-arrow" />}
                    </React.Fragment>
                  );
                })}
                {selected.status === "rejected" && <span className="rtv-tl-rejected">Rejected</span>}
              </div>

              {selected.status === "pending_approval" && (
                <div className="rtv-action-bar">
                  {!rejecting ? (
                    <>
                      <div className="rtv-action-hint">
                        <ShieldCheck size={13} />
                        Awaiting approval before it can ship.
                      </div>
                      <div className="rtv-action-buttons">
                        <button
                          type="button"
                          className="rtv-btn-ghost-danger"
                          onClick={() => setRejecting(true)}
                          disabled={actionSubmitting}
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          className="rtv-btn-primary"
                          onClick={approveReturn}
                          disabled={actionSubmitting}
                        >
                          <ShieldCheck size={14} />
                          {actionSubmitting ? "Approving…" : "Approve & Ship"}
                        </button>
                      </div>
                    </>
                  ) : (
                    <RejectReasonForm
                      submitting={actionSubmitting}
                      onCancel={() => setRejecting(false)}
                      onConfirm={rejectReturn}
                    />
                  )}
                </div>
              )}

              {selected.status === "shipped" && (
                <div className="rtv-action-bar">
                  <div className="rtv-action-hint">
                    <TruckIcon size={13} />
                    On its way to the vendor.
                  </div>
                  <div className="rtv-action-buttons">
                    <button
                      type="button"
                      className="rtv-btn-ghost-outline"
                      onClick={emailReturn}
                      disabled={actionSubmitting}
                    >
                      <Mail size={14} />
                      {actionSubmitting ? "Sending…" : "Email Vendor"}
                    </button>
                    <button
                      type="button"
                      className="rtv-btn-primary"
                      onClick={completeReturn}
                      disabled={actionSubmitting}
                    >
                      <PackageCheck size={14} />
                      {actionSubmitting ? "Updating…" : "Mark Completed"}
                    </button>
                  </div>
                </div>
              )}

              {selected.status === "completed" && (
                <div className="rtv-action-bar">
                  <div className="rtv-action-hint">
                    <CheckCircle2 size={13} />
                    Resolved by the vendor.
                  </div>
                  <div className="rtv-action-buttons">
                    <button
                      type="button"
                      className="rtv-btn-ghost-outline"
                      onClick={emailReturn}
                      disabled={actionSubmitting}
                    >
                      <Mail size={14} />
                      {actionSubmitting ? "Sending…" : "Resend Notice"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {showNewForm && (
        <Modal title="New return to vendor" onClose={() => setShowNewForm(false)}>
          <NewReturnForm receivableStock={receivableStock} onDone={() => setShowNewForm(false)} />
        </Modal>
      )}

      <style>{`
        .rtv-root {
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
        .rtv-root * { box-sizing: border-box; }

        .rtv-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
        .rtv-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .rtv-title { font-size: 22px; font-weight: 700; margin: 0; }
        .rtv-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }
        .rtv-subtitle b { color: var(--amber); }

        .rtv-btn-primary {
          display: inline-flex; align-items: center; gap: 7px; background: var(--amber); color: #201803; border: none;
          font-weight: 600; font-size: 12.5px; padding: 0 16px; height: 38px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rtv-btn-primary:hover { filter: brightness(1.06); }
        .rtv-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

        .rtv-btn-ghost {
          background: transparent; border: none; color: var(--text-muted); font-size: 12.5px; padding: 0 12px;
          height: 36px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rtv-btn-ghost:hover { color: var(--text); }

        .rtv-stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
        .rtv-stat { display: flex; align-items: center; gap: 10px; background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
        .rtv-stat-icon { width: 30px; height: 30px; border-radius: 7px; background: var(--surface-sunken); color: var(--amber); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .rtv-stat-icon.rtv-tone-warn { color: var(--amber); }
        .rtv-stat-icon.rtv-tone-sky { color: var(--sky); }
        .rtv-stat-value { font-size: 18px; font-weight: 700; line-height: 1.2; }
        .rtv-stat-label { font-size: 11px; color: var(--text-muted); margin-top: 1px; }

        .rtv-layout { display: grid; grid-template-columns: 400px 1fr; gap: 16px; align-items: start; }
        .rtv-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }

        .rtv-panel-head { padding: 14px 16px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
        .rtv-search { display: flex; align-items: center; gap: 8px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 0 10px; height: 36px; }
        .rtv-search svg { color: var(--text-muted); flex-shrink: 0; }
        .rtv-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 13px; font-family: 'Inter', sans-serif; }
        .rtv-filter-row { display: flex; gap: 6px; flex-wrap: wrap; }
        .rtv-filter-chip {
          font-size: 11.5px; padding: 0 11px; height: 30px; border-radius: 6px; border: 1px solid var(--border);
          background: transparent; color: var(--text-muted); cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rtv-filter-chip.is-active { color: var(--text); border-color: var(--amber-dim); background: var(--surface-raised); }

        .rtv-list { max-height: 560px; overflow-y: auto; }
        .rtv-row { padding: 13px 16px; border-bottom: 1px solid var(--border); cursor: pointer; display: flex; flex-direction: column; gap: 7px; }
        .rtv-row:hover { background: var(--surface-raised); }
        .rtv-row.is-selected { background: var(--surface-raised); box-shadow: inset 2px 0 0 var(--amber); }

        .rtv-row-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .rtv-row-number { font-family: 'JetBrains Mono', monospace; font-size: 12.5px; font-weight: 600; }
        .rtv-row-meta { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--text-muted); }
        .rtv-row-bottom { display: flex; align-items: center; justify-content: flex-end; font-size: 11px; color: var(--text-muted); }
        .rtv-row-value { font-family: 'JetBrains Mono', monospace; color: var(--text); }

        .rtv-pill { font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 100px; white-space: nowrap; }
        .rtv-pill-muted { background: var(--surface-sunken); color: var(--text-muted); border: 1px solid var(--border); }
        .rtv-pill-pending { background: rgba(226, 163, 54, 0.15); color: var(--amber); }
        .rtv-pill-partial { background: rgba(111, 168, 201, 0.15); color: var(--sky); }
        .rtv-pill-complete { background: rgba(124, 184, 138, 0.15); color: var(--green); }
        .rtv-pill-danger { background: rgba(217, 105, 95, 0.15); color: var(--red); }

        .rtv-empty { padding: 48px 16px; text-align: center; color: var(--text-muted); font-size: 12.5px; }
        .rtv-empty svg { margin-bottom: 10px; opacity: 0.6; }
        .rtv-empty-title { font-size: 13px; color: var(--text); margin-bottom: 4px; }
        .rtv-empty-sub { font-size: 12px; }

        .rtv-detail-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 18px 20px; border-bottom: 1px solid var(--border); gap: 12px; }
        .rtv-detail-kicker { display: flex; align-items: center; gap: 6px; font-family: 'JetBrains Mono', monospace; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); }
        .rtv-detail-number { font-family: 'JetBrains Mono', monospace; font-size: 19px; font-weight: 700; margin-top: 4px; }
        .rtv-detail-supplier { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-muted); margin-top: 4px; }

        .rtv-detail-meta { display: grid; grid-template-columns: repeat(2, 1fr); border-bottom: 1px solid var(--border); }
        .rtv-meta-item { padding: 14px 20px; border-right: 1px solid var(--border); display: flex; flex-direction: column; gap: 4px; }
        .rtv-meta-item:last-child { border-right: none; }
        .rtv-meta-label { font-size: 10.5px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
        .rtv-meta-value { font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 5px; }
        .rtv-meta-mono { font-family: 'JetBrains Mono', monospace; }

        .rtv-items-section { padding: 16px 20px; }
        .rtv-items-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); font-weight: 600; margin-bottom: 10px; }
        .rtv-items-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .rtv-items-table th { text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--text-muted); font-weight: 600; padding: 0 10px 8px; border-bottom: 1px solid var(--border); }
        .rtv-items-table th.rtv-num { text-align: right; }
        .rtv-items-table td { padding: 10px; border-bottom: 1px solid var(--border); }
        .rtv-items-table td.rtv-num { text-align: right; font-family: 'JetBrains Mono', monospace; }
        .rtv-items-table tr:last-child td { border-bottom: none; }
        .rtv-part-name { font-weight: 600; }
        .rtv-part-sku { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); margin-top: 2px; }
        .rtv-reason-tag { font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 100px; background: rgba(196, 85, 44, 0.15); color: #d98a5f; }

        .rtv-notes-block { padding: 0 20px 16px; }
        .rtv-notes-label { display: flex; align-items: center; gap: 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--text-muted); font-weight: 600; margin-bottom: 6px; }
        .rtv-notes-text { font-size: 12.5px; color: var(--text); background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; line-height: 1.5; }

        .rtv-timeline { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; padding: 14px 20px 20px; border-top: 1px solid var(--border); }
        .rtv-tl-step { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-muted); }
        .rtv-tl-step.is-active { color: var(--green); font-weight: 600; }
        .rtv-tl-dot { width: 16px; height: 16px; border-radius: 50%; border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; color: var(--green); }
        .rtv-tl-step.is-active .rtv-tl-dot { border-color: var(--green); }
        .rtv-tl-arrow { color: var(--border); flex-shrink: 0; }
        .rtv-tl-rejected { margin-left: 8px; font-size: 10.5px; font-weight: 700; color: var(--red); }

        .rtv-action-bar {
          padding: 14px 20px 20px; border-top: 1px solid var(--border);
          display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
        }
        .rtv-action-hint { display: flex; align-items: center; gap: 7px; font-size: 12px; color: var(--text-muted); }
        .rtv-action-buttons { display: flex; gap: 8px; }

        .rtv-btn-ghost-outline {
          display: inline-flex; align-items: center; gap: 7px; background: transparent; border: 1px solid var(--border);
          color: var(--text); font-weight: 600; font-size: 12.5px; padding: 0 14px; height: 36px; border-radius: 6px;
          cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rtv-btn-ghost-outline:hover { background: var(--surface-sunken); }
        .rtv-btn-ghost-outline:disabled { opacity: 0.5; cursor: not-allowed; }

        .rtv-btn-ghost-danger {
          background: transparent; border: 1px solid rgba(217, 105, 95, 0.4); color: var(--red);
          font-weight: 600; font-size: 12.5px; padding: 0 14px; height: 36px; border-radius: 6px;
          cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rtv-btn-ghost-danger:hover { background: rgba(217, 105, 95, 0.1); }
        .rtv-btn-ghost-danger:disabled { opacity: 0.5; cursor: not-allowed; }

        .rtv-btn-danger {
          display: inline-flex; align-items: center; gap: 7px; background: var(--red); color: #2a0d0a; border: none;
          font-weight: 600; font-size: 12.5px; padding: 0 14px; height: 36px; border-radius: 6px;
          cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rtv-btn-danger:hover { filter: brightness(1.06); }
        .rtv-btn-danger:disabled { opacity: 0.5; cursor: not-allowed; }

        .rtv-reject-form { display: flex; flex-direction: column; gap: 8px; width: 100%; }
        .rtv-reject-label { font-size: 11.5px; color: var(--text-muted); }
        .rtv-reject-actions { display: flex; justify-content: flex-end; gap: 8px; }

        .rtv-icon-btn {
          background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 6px;
          border-radius: 5px; display: inline-flex; align-items: center; justify-content: center;
        }
        .rtv-icon-btn:hover { color: var(--text); background: var(--surface-sunken); }

        .rtv-modal-backdrop {
          position: fixed; inset: 0; background: rgba(0,0,0,0.6);
          display: flex; align-items: center; justify-content: center;
          padding: 16px; z-index: 50;
        }
        .rtv-modal {
          width: 100%; max-width: 520px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 20px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
          max-height: 90vh;
          overflow-y: auto;
        }
        .rtv-modal-head {
          display: flex; align-items: center; justify-content: space-between;
          font-size: 14px; font-weight: 600; margin-bottom: 16px;
        }

        .rtv-form { display: flex; flex-direction: column; gap: 14px; }
        .rtv-form-hint { font-size: 12px; color: var(--text-muted); }
        .rtv-form-errors {
          font-size: 12px; color: var(--red); background: rgba(217, 105, 95, 0.1);
          border: 1px solid rgba(217, 105, 95, 0.3); border-radius: 6px; padding: 8px 10px;
          display: flex; flex-direction: column; gap: 4px;
        }

        .rtv-pick-list { display: flex; flex-direction: column; gap: 8px; max-height: 300px; overflow-y: auto; }
        .rtv-pick-row {
          display: flex; align-items: flex-start; gap: 10px; padding: 10px; border: 1px solid var(--border);
          border-radius: 8px; cursor: pointer; background: var(--surface);
        }
        .rtv-pick-row.is-checked { border-color: var(--amber-dim); background: var(--surface-sunken); }
        .rtv-pick-row input[type="checkbox"] { margin-top: 3px; }
        .rtv-pick-main { flex: 1; min-width: 0; }
        .rtv-pick-name { font-size: 13px; font-weight: 600; }
        .rtv-pick-meta { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
        .rtv-pick-sku { font-family: 'JetBrains Mono', monospace; }
        .rtv-pick-controls { display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; }

        .rtv-qty-input {
          width: 64px; height: 28px; background: var(--surface-sunken); border: 1px solid var(--border);
          border-radius: 5px; color: var(--text); font-size: 12px; text-align: right; padding: 0 8px;
          font-family: 'JetBrains Mono', monospace;
        }
        .rtv-reason-select {
          height: 28px; background: var(--surface-sunken); border: 1px solid var(--border);
          border-radius: 5px; color: var(--text); font-size: 11px; padding: 0 6px; font-family: 'Inter', sans-serif;
        }



        .rtv-field label { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); margin-bottom: 6px; }
        .rtv-textarea {
          width: 100%; background: var(--surface); border: 1px solid var(--border); border-radius: 6px;
          color: var(--text); font-size: 13px; padding: 9px 11px; resize: vertical; font-family: 'Inter', sans-serif;
        }
        .rtv-textarea:focus { outline: none; border-color: var(--amber-dim); }

        .rtv-form-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; border-top: 1px solid var(--border); padding-top: 14px; flex-wrap: wrap; }
        .rtv-form-total { display: flex; flex-direction: column; }
        .rtv-total-label { font-size: 10.5px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
        .rtv-total-value { font-size: 16px; font-weight: 700; font-family: 'JetBrains Mono', monospace; }
        .rtv-form-actions { display: flex; gap: 8px; }

        @media (max-width: 900px) {
          .rtv-layout { grid-template-columns: 1fr; }
          .rtv-stats-row { grid-template-columns: repeat(2, 1fr); }
          .rtv-detail-meta { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}

ReturnToVendor.layout = (page) => <AdminLayout children={page}/>;