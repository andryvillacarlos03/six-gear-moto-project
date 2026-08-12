import React, { useState } from "react";
import { Head, router, useForm } from "@inertiajs/react";
import {
  Search,
  Plus,
  Phone,
  Mail,
  MapPin,
  Pencil,
  Trash2,
  Package,
  AlertTriangle,
  Wallet,
  CalendarClock,
  Building2,
  Info,
  X,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";
import { flashModal } from "@/tools/tools";

// ---------------------------------------------------------------------
// SUPPLIER DIRECTORY — live data
//
// suppliers / stats come from
// ProcurementAndSupplierManagementServices@supplier_directory_service
// via ProcurementAndSupplierManagementController@supplier_directory_index.
// Each supplier already carries its computed counters (parts_count,
// low_stock_count, total_spend, last_restock_at) and its "parts" array
// for the detail-panel table.
//
// Follows the same conventions as CategoryBrandSetup: flashModal for
// toasts/confirm-delete, a generic Modal wrapper, a StatusToggle
// switch, and the page assigned via .layout rather than wrapping
// AdminLayout inline.
// ---------------------------------------------------------------------

const peso = (n) => `₱${Number(n ?? 0).toLocaleString("en-PH")}`;

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })
    : "—";

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="sdr-stat">
      <div className={`sdr-stat-icon ${tone ?? ""}`}>
        <Icon size={15} />
      </div>
      <div>
        <div className="sdr-stat-value">{value}</div>
        <div className="sdr-stat-label">{label}</div>
      </div>
    </div>
  );
}

function StatusPill({ isActive }) {
  return <span className={`sdr-pill ${isActive ? "is-active" : "is-inactive"}`}>{isActive ? "Active" : "Inactive"}</span>;
}

function StatusToggle({ isActive, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!isActive)}
      className={`sdr-toggle${isActive ? " is-on" : ""}`}
      aria-pressed={isActive}
      title={isActive ? "Active — click to deactivate" : "Inactive — click to activate"}
    >
      <span className="sdr-toggle-knob" />
    </button>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="sdr-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sdr-modal">
        <div className="sdr-modal-head">
          <span>{title}</span>
          <button type="button" onClick={onClose} className="sdr-icon-btn" aria-label="Close">
            <X size={15} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// --- Supplier form ---------------------------------------------------------

function SupplierForm({ supplier, onDone }) {
  const isEdit = Boolean(supplier);
  const form = useForm({
    name: supplier?.name ?? "",
    contact_person: supplier?.contact_person ?? "",
    phone: supplier?.phone ?? "",
    email: supplier?.email ?? "",
    address: supplier?.address ?? "",
    is_active: supplier?.is_active ?? true,
  });

  const submit = (e) => {
    e.preventDefault();
    const options = {
      preserveScroll: true,
      onSuccess: () => {
        flashModal.toast(isEdit ? "Supplier updated" : "Supplier added");
        onDone();
      },
      onError: () => flashModal.toast("Couldn't save supplier", "error"),
    };
    if (isEdit) {
      form.put(route("procurement.suppliers.update", supplier.id), options);
    } else {
      form.post(route("procurement.suppliers.store"), options);
    }
  };

  return (
    <form onSubmit={submit} className="sdr-form">
      <div className="sdr-field">
        <label>Name</label>
        <input
          type="text"
          className="sdr-input"
          value={form.data.name}
          onChange={(e) => form.setData("name", e.target.value)}
          placeholder="e.g. Denso Philippines Corp."
          autoFocus
        />
        {form.errors.name && <p className="sdr-error">{form.errors.name}</p>}
      </div>

      <div className="sdr-field">
        <label>Contact person</label>
        <input
          type="text"
          className="sdr-input"
          value={form.data.contact_person}
          onChange={(e) => form.setData("contact_person", e.target.value)}
          placeholder="e.g. Maria Santos"
        />
        {form.errors.contact_person && <p className="sdr-error">{form.errors.contact_person}</p>}
      </div>

      <div className="sdr-field-inline">
        <div className="sdr-field">
          <label>Phone</label>
          <input
            type="text"
            className="sdr-input"
            value={form.data.phone}
            onChange={(e) => form.setData("phone", e.target.value.replace(/\D/g, "").slice(0, 11))}
            placeholder="09171234567"
            inputMode="numeric"
            maxLength={11}
          />
          {form.errors.phone && <p className="sdr-error">{form.errors.phone}</p>}
        </div>

        <div className="sdr-field">
          <label>Email</label>
          <input
            type="email"
            className="sdr-input"
            value={form.data.email}
            onChange={(e) => form.setData("email", e.target.value)}
            placeholder="name@supplier.com"
          />
          {form.errors.email && <p className="sdr-error">{form.errors.email}</p>}
        </div>
      </div>

      <div className="sdr-field">
        <label>Address</label>
        <textarea
          className="sdr-input sdr-textarea"
          rows={2}
          value={form.data.address}
          onChange={(e) => form.setData("address", e.target.value)}
          placeholder="Street, city, province"
        />
        {form.errors.address && <p className="sdr-error">{form.errors.address}</p>}
      </div>

      <label className="sdr-checkbox">
        <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData("is_active", e.target.checked)} />
        Active supplier
      </label>

      <div className="sdr-form-actions">
        <button type="button" onClick={onDone} className="sdr-btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={form.processing} className="sdr-btn-primary">
          {isEdit ? "Save changes" : "Add supplier"}
        </button>
      </div>
    </form>
  );
}

// --- Page ---------------------------------------------------------

function SupplierDirectory({ suppliers = [], stats = {} }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | active | inactive
  const [selectedId, setSelectedId] = useState(suppliers[0]?.id ?? null);
  const [modal, setModal] = useState(null); // { supplier: Supplier|null } | null — null supplier = add mode

  const filtered = suppliers.filter((s) => {
    const q = search.trim().toLowerCase();
    if (q && !(s.name.toLowerCase().includes(q) || (s.contact_person ?? "").toLowerCase().includes(q))) {
      return false;
    }
    if (statusFilter === "active" && !s.is_active) return false;
    if (statusFilter === "inactive" && s.is_active) return false;
    return true;
  });

  const selected = suppliers.find((s) => s.id === selectedId) ?? filtered[0];
  const selectedParts = selected?.parts ?? [];

  const toggleStatus = (supplier, isActive) =>
    router.patch(
      route("procurement.suppliers.status", supplier.id),
      { is_active: isActive },
      {
        preserveScroll: true,
        onSuccess: () => flashModal.toast(isActive ? "Supplier activated" : "Supplier deactivated"),
        onError: () => flashModal.toast("Couldn't update supplier status", "error"),
      }
    );

  const destroy = (supplier) => {
    flashModal.confirmDelete({
      identifier: supplier.id,
      routeName: "procurement.suppliers.remove",
      title: "Delete supplier?",
      description: `Delete "${supplier.name}"? This cannot be undone.`,
      confirmIcon: <Trash2 size={20} />,
      errorIcon: <AlertTriangle size={20} />,
    });
  };

  return (
    <div className="sdr-root">
      <Head title="Supplier Directory"/>
      <div className="sdr-header">
        <div>
          <div className="sdr-eyebrow">INVENTORY / SUPPLIER DIRECTORY</div>
          <h1 className="sdr-title">Supplier Directory</h1>
          <p className="sdr-subtitle">
            <b>{suppliers.length}</b> suppliers · <b>{stats.needing_attention ?? 0}</b> need attention
          </p>
        </div>
        <button type="button" className="sdr-btn-primary" onClick={() => setModal({ supplier: null })}>
          <Plus size={14} />
          Add supplier
        </button>
      </div>

      <div className="sdr-stats-row">
        <StatCard icon={Building2} label="Total suppliers" value={stats.total ?? suppliers.length} />
        <StatCard icon={Package} label="Active suppliers" value={stats.active ?? 0} />
        <StatCard icon={Wallet} label="Parts sourced" value={stats.parts_sourced ?? 0} />
        <StatCard icon={AlertTriangle} label="Need attention" value={stats.needing_attention ?? 0} tone="sdr-tone-warn" />
      </div>

      <div className="sdr-explainer">
        <Info size={14} />
        <span>
          Parts sourced, low/out-of-stock counts, total spend, and last restock date are all computed live from
          parts, variants, stock levels, and purchase-receipt adjustments — nothing here is entered by hand.
        </span>
      </div>

      <div className="sdr-layout">
        {/* LEFT: searchable supplier list */}
        <div className="sdr-panel">
          <div className="sdr-panel-head">
            <div className="sdr-search">
              <Search size={14} />
              <input placeholder="Search name or contact person…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="sdr-filter-row">
              {[
                { key: "all", label: "All" },
                { key: "active", label: "Active" },
                { key: "inactive", label: "Inactive" },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`sdr-filter-chip ${statusFilter === f.key ? "is-active" : ""}`}
                  onClick={() => setStatusFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="sdr-list">
            {filtered.length === 0 ? (
              <div className="sdr-empty">
                {suppliers.length === 0 ? (
                  <>
                    <Building2 size={22} />
                    <div className="sdr-empty-title">No suppliers yet</div>
                    <div className="sdr-empty-sub">Add your first supplier to start sourcing parts.</div>
                  </>
                ) : (
                  <>
                    <Search size={22} />
                    <div className="sdr-empty-title">No suppliers match "{search}"</div>
                    <div className="sdr-empty-sub">Try a different name, or clear the filter.</div>
                  </>
                )}
              </div>
            ) : (
              filtered.map((s) => (
                <div
                  key={s.id}
                  className={`sdr-row ${selected?.id === s.id ? "is-selected" : ""}`}
                  onClick={() => setSelectedId(s.id)}
                >
                  <div className="sdr-row-main">
                    <div className="sdr-row-top">
                      <span className="sdr-row-name">{s.name}</span>
                      <StatusPill isActive={s.is_active} />
                    </div>
                    <div className="sdr-row-meta">
                      {s.contact_person || "No contact set"} · {s.phone || "—"}
                    </div>
                  </div>
                  <div className="sdr-row-side">
                    <div className="sdr-row-counts">
                      <span className="sdr-row-parts">{s.parts_count} parts</span>
                      {s.low_stock_count > 0 && (
                        <span className="sdr-row-low">
                          <AlertTriangle size={11} />
                          {s.low_stock_count} low
                        </span>
                      )}
                    </div>
                    <div className="sdr-row-actions">
                      <button
                        type="button"
                        className="sdr-icon-btn"
                        title="Edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          setModal({ supplier: s });
                        }}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="sdr-icon-btn sdr-icon-btn-danger"
                        title="Delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          destroy(s);
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT: selected supplier detail */}
        <div className="sdr-panel">
          {!selected ? (
            <div className="sdr-empty">Select a supplier to view details.</div>
          ) : (
            <>
              <div className="sdr-detail-head">
                <div>
                  <div className="sdr-detail-name-row">
                    <h2 className="sdr-detail-name">{selected.name}</h2>
                    <StatusToggle isActive={selected.is_active} onChange={(val) => toggleStatus(selected, val)} />
                  </div>
                  <div className="sdr-detail-contact">{selected.contact_person || "No contact set"}</div>
                </div>
                <div className="sdr-detail-actions">
                  <button type="button" className="sdr-btn-secondary" onClick={() => setModal({ supplier: selected })}>
                    <Pencil size={13} />
                    Edit
                  </button>
                  <button type="button" className="sdr-icon-btn sdr-icon-btn-danger" title="Delete" onClick={() => destroy(selected)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div className="sdr-contact-grid">
                <div className="sdr-contact-item">
                  <Phone size={13} />
                  <span>{selected.phone || "—"}</span>
                </div>
                <div className="sdr-contact-item">
                  <Mail size={13} />
                  <span>{selected.email || "—"}</span>
                </div>
                <div className="sdr-contact-item sdr-contact-address">
                  <MapPin size={13} />
                  <span>{selected.address || "—"}</span>
                </div>
              </div>

              <div className="sdr-metrics-row">
                <div className="sdr-metric">
                  <span className="sdr-metric-label">Parts supplied</span>
                  <span className="sdr-metric-value">{selected.parts_count}</span>
                </div>
                <div className="sdr-metric">
                  <span className="sdr-metric-label">Low / out of stock</span>
                  <span className={`sdr-metric-value ${selected.low_stock_count > 0 ? "sdr-tone-warn" : ""}`}>
                    {selected.low_stock_count}
                  </span>
                </div>
                <div className="sdr-metric">
                  <span className="sdr-metric-label">Total spend</span>
                  <span className="sdr-metric-value">{peso(selected.total_spend)}</span>
                </div>
                <div className="sdr-metric">
                  <span className="sdr-metric-label">Last restock</span>
                  <span className="sdr-metric-value sdr-metric-date">
                    <CalendarClock size={12} />
                    {formatDate(selected.last_restock_at)}
                  </span>
                </div>
              </div>

              <div className="sdr-parts-section">
                <div className="sdr-parts-title">Parts supplied</div>
                {selectedParts.length === 0 ? (
                  <div className="sdr-empty sdr-empty-inline">No parts sourced from this supplier yet.</div>
                ) : (
                  <table className="sdr-parts-table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Part</th>
                        <th>Qty</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedParts.map((p) => (
                        <tr key={p.sku}>
                          <td className="sdr-parts-sku">{p.sku}</td>
                          <td>{p.name}</td>
                          <td>{p.qty}</td>
                          <td>
                            <span className={`sdr-stock-pill sdr-stock-${p.status}`}>
                              {p.status === "ok" ? "In stock" : p.status === "low" ? "Low" : "Out"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {modal && (
        <Modal title={modal.supplier ? "Edit supplier" : "Add supplier"} onClose={() => setModal(null)}>
          <SupplierForm supplier={modal.supplier} onDone={() => setModal(null)} />
        </Modal>
      )}

      <style>{`
        .sdr-root {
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

          font-family: 'Inter', sans-serif;
          background: var(--bg);
          color: var(--text);
          min-height: 100vh;
          box-sizing: border-box;
          padding: 24px 28px 40px;
        }
        .sdr-root * { box-sizing: border-box; }

        .sdr-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
        .sdr-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .sdr-title { font-size: 22px; font-weight: 700; margin: 0; }
        .sdr-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }
        .sdr-subtitle b { color: var(--amber); }

        .sdr-btn-primary {
          display: inline-flex; align-items: center; gap: 7px; background: var(--amber); color: #201803; border: none;
          font-weight: 600; font-size: 12.5px; padding: 0 16px; height: 38px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .sdr-btn-primary:hover { filter: brightness(1.06); }
        .sdr-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

        .sdr-btn-secondary {
          display: inline-flex; align-items: center; gap: 6px; background: var(--surface-raised); color: var(--text); border: 1px solid var(--border);
          font-weight: 600; font-size: 12px; padding: 0 13px; height: 32px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .sdr-btn-secondary:hover { border-color: var(--amber-dim); }

        .sdr-btn-ghost {
          background: transparent; border: none; color: var(--text-muted); font-size: 12.5px; padding: 0 12px;
          height: 36px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .sdr-btn-ghost:hover { color: var(--text); }

        .sdr-stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
        .sdr-stat { display: flex; align-items: center; gap: 10px; background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
        .sdr-stat-icon { width: 30px; height: 30px; border-radius: 7px; background: var(--surface-sunken); color: var(--amber); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .sdr-stat-icon.sdr-tone-warn { color: var(--red); }
        .sdr-stat-value { font-size: 18px; font-weight: 700; line-height: 1.2; }
        .sdr-stat-label { font-size: 11px; color: var(--text-muted); margin-top: 1px; }

        .sdr-explainer {
          display: flex; align-items: flex-start; gap: 9px; background: rgba(226,163,54,0.08);
          border: 1px solid rgba(226,163,54,0.22); color: var(--text-muted); border-radius: 8px;
          padding: 10px 13px; font-size: 12px; line-height: 1.5; margin-bottom: 16px;
        }
        .sdr-explainer svg { flex-shrink: 0; margin-top: 1px; color: var(--amber); }

        .sdr-layout { display: grid; grid-template-columns: 400px 1fr; gap: 16px; align-items: start; }
        .sdr-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }

        .sdr-panel-head { padding: 14px 16px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
        .sdr-search { display: flex; align-items: center; gap: 8px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 0 10px; height: 36px; }
        .sdr-search svg { color: var(--text-muted); flex-shrink: 0; }
        .sdr-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 13px; font-family: 'Inter', sans-serif; }
        .sdr-filter-row { display: flex; gap: 6px; }
        .sdr-filter-chip {
          font-size: 11.5px; padding: 0 11px; height: 30px; border-radius: 6px; border: 1px solid var(--border);
          background: transparent; color: var(--text-muted); cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .sdr-filter-chip.is-active { color: var(--text); border-color: var(--amber-dim); background: var(--surface-raised); }

        .sdr-list { max-height: 560px; overflow-y: auto; }
        .sdr-row {
          display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 16px;
          border-bottom: 1px solid var(--border); cursor: pointer;
        }
        .sdr-row:hover { background: var(--surface-raised); }
        .sdr-row.is-selected { background: var(--surface-raised); box-shadow: inset 2px 0 0 var(--amber); }
        .sdr-row-main { min-width: 0; }
        .sdr-row-top { display: flex; align-items: center; gap: 8px; }
        .sdr-row-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sdr-row-meta { font-size: 11.5px; color: var(--text-muted); margin-top: 3px; }
        .sdr-row-side { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
        .sdr-row-counts { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
        .sdr-row-parts { font-size: 11px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; }
        .sdr-row-low { display: inline-flex; align-items: center; gap: 3px; font-size: 10.5px; color: var(--red); font-weight: 600; }
        .sdr-row-actions { display: flex; gap: 2px; }

        .sdr-empty { padding: 40px 16px; text-align: center; color: var(--text-muted); font-size: 12.5px; }
        .sdr-empty svg { margin-bottom: 10px; opacity: 0.6; }
        .sdr-empty-title { font-size: 13px; color: var(--text); margin-bottom: 4px; }
        .sdr-empty-sub { font-size: 12px; }
        .sdr-empty-inline { padding: 20px; }

        .sdr-pill { font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 100px; white-space: nowrap; }
        .sdr-pill.is-active { background: rgba(124, 184, 138, 0.15); color: var(--green); }
        .sdr-pill.is-inactive { background: var(--surface-sunken); color: var(--text-muted); border: 1px solid var(--border); }

        .sdr-toggle {
          width: 32px; height: 18px; background: var(--border); border: none; border-radius: 9px;
          position: relative; cursor: pointer; padding: 2px; transition: background 0.15s; flex-shrink: 0;
        }
        .sdr-toggle.is-on { background: var(--green); }
        .sdr-toggle-knob { display: block; width: 14px; height: 14px; background: #fff; border-radius: 50%; transform: translateX(0); transition: transform 0.15s; }
        .sdr-toggle.is-on .sdr-toggle-knob { transform: translateX(14px); }

        .sdr-icon-btn {
          background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 6px;
          border-radius: 5px; display: inline-flex; align-items: center; justify-content: center;
        }
        .sdr-icon-btn:hover { color: var(--text); background: var(--surface-sunken); }
        .sdr-icon-btn-danger:hover { color: var(--rust); }

        .sdr-detail-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 18px 20px; border-bottom: 1px solid var(--border); }
        .sdr-detail-name-row { display: flex; align-items: center; gap: 10px; }
        .sdr-detail-name { font-size: 17px; font-weight: 700; margin: 0; }
        .sdr-detail-contact { font-size: 12.5px; color: var(--text-muted); margin-top: 4px; }
        .sdr-detail-actions { display: flex; align-items: center; gap: 6px; }

        .sdr-contact-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; padding: 16px 20px; border-bottom: 1px solid var(--border); }
        .sdr-contact-item { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--text); }
        .sdr-contact-item svg { color: var(--text-muted); flex-shrink: 0; }
        .sdr-contact-address { grid-column: 1 / -1; }

        .sdr-metrics-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; border-bottom: 1px solid var(--border); }
        .sdr-metric { padding: 14px 20px; border-right: 1px solid var(--border); display: flex; flex-direction: column; gap: 4px; }
        .sdr-metric:last-child { border-right: none; }
        .sdr-metric-label { font-size: 10.5px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
        .sdr-metric-value { font-size: 15px; font-weight: 700; }
        .sdr-metric-value.sdr-tone-warn { color: var(--red); }
        .sdr-metric-date { display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 600; }

        .sdr-parts-section { padding: 16px 20px; }
        .sdr-parts-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); font-weight: 600; margin-bottom: 10px; }
        .sdr-parts-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .sdr-parts-table th {
          text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--text-muted);
          font-weight: 600; padding: 0 10px 8px; border-bottom: 1px solid var(--border);
        }
        .sdr-parts-table td { padding: 9px 10px; border-bottom: 1px solid var(--border); }
        .sdr-parts-table tr:last-child td { border-bottom: none; }
        .sdr-parts-sku { font-family: 'JetBrains Mono', monospace; font-size: 11.5px; color: var(--text-muted); white-space: nowrap; }

        .sdr-stock-pill { font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 100px; }
        .sdr-stock-ok { background: rgba(124, 184, 138, 0.15); color: var(--green); }
        .sdr-stock-low { background: rgba(226, 163, 54, 0.15); color: var(--amber); }
        .sdr-stock-out { background: rgba(217, 105, 95, 0.15); color: var(--red); }

        .sdr-modal-backdrop {
          position: fixed; inset: 0; background: rgba(0,0,0,0.6);
          display: flex; align-items: center; justify-content: center;
          padding: 16px; z-index: 50;
        }
        .sdr-modal {
          width: 100%; max-width: 440px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 20px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
          max-height: 90vh;
          overflow-y: auto;
        }
        .sdr-modal-head {
          display: flex; align-items: center; justify-content: space-between;
          font-size: 14px; font-weight: 600; margin-bottom: 16px;
        }

        .sdr-form { display: flex; flex-direction: column; gap: 14px; }
        .sdr-field label { display: block; font-size: 12px; color: var(--text-muted); margin-bottom: 5px; }
        .sdr-field-inline { display: flex; gap: 12px; }
        .sdr-field-inline .sdr-field { flex: 1; }
        .sdr-input {
          width: 100%; height: 36px; background: var(--surface); border: 1px solid var(--border);
          border-radius: 6px; color: var(--text); font-size: 13px; padding: 0 10px; font-family: 'Inter', sans-serif;
        }
        .sdr-input:focus { outline: none; border-color: var(--amber-dim); }
        .sdr-textarea { height: auto; padding: 8px 10px; resize: vertical; }
        .sdr-error { margin-top: 5px; font-size: 11.5px; color: var(--rust); }
        .sdr-checkbox { display: flex; align-items: center; gap: 7px; font-size: 13px; color: var(--text); cursor: pointer; }
        .sdr-form-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }

        @media (max-width: 900px) {
          .sdr-layout { grid-template-columns: 1fr; }
          .sdr-stats-row { grid-template-columns: repeat(2, 1fr); }
          .sdr-metrics-row { grid-template-columns: repeat(2, 1fr); }
          .sdr-contact-grid { grid-template-columns: 1fr; }
          .sdr-field-inline { flex-direction: column; gap: 14px; }
        }
      `}</style>
    </div>
  );
}

SupplierDirectory.layout = (page) => <AdminLayout children={page} />;

export default SupplierDirectory;