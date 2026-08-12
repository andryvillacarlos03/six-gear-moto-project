import React, { useEffect, useMemo, useRef, useState } from "react";
import { Head, router, useForm } from "@inertiajs/react";
import axios from "axios";
import {
  Search,
  Plus,
  X,
  Info,
  Circle,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// STOCK ADJUSTMENT LEDGER — wired to real data
//
// Data (ledger, variants, causers, stats) is server-provided via
// InventoryManagementServices::stock_adjustments_index_service(), from
// a controller action expected at route('inventory.stock-adjustments.index').
// Filtering/pagination round-trip through that same route (Inertia
// preserveState visits); "New adjustment" posts to
// route('inventory.stock-adjustments.store'), which should call
// InventoryManagementServices::store_manual_stock_adjustment_service().
// The drill-in drawer fetches a variant's full history from
// route('inventory.stock-adjustments.variant-history', variantId), which
// should call stock_adjustment_variant_history_service() — kept as a
// plain JSON endpoint (not an Inertia visit) so opening a row doesn't
// reset the filtered table underneath it.
//
// REASON_META below is presentation only (labels/colors for the fixed
// set of StockAdjustment reason enum values) — everything else on this
// page is real data.
// ---------------------------------------------------------------------

const REASON_META = {
  purchase_receipt: { label: "Purchase receipt", cls: "sal-badge-receipt", dot: "#5dcaa5" },
  pos_sale: { label: "POS sale", cls: "sal-badge-sale", dot: "#6b9bd1" },
  return: { label: "Return", cls: "sal-badge-return", dot: "#5dcaa5" },
  manual_count: { label: "Manual count", cls: "sal-badge-manual", dot: "#e2a336" },
  damage: { label: "Damage", cls: "sal-badge-damage", dot: "#c4552c" },
};

// Mirrors StockAdjustment::MANUAL_REASONS on the backend — purchase_receipt
// and pos_sale are system-written only and deliberately excluded here.
// The server re-validates this; this list only controls what's offered.
const MANUAL_REASONS = ["manual_count", "damage", "return"];

function fmtDate(iso) {
  const d = new Date(iso);
  const day = d.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
  const time = d.toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit", hour12: true });
  return (
    <>
      <span className="sal-datetime-day">{day}</span> · {time}
    </>
  );
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n) + "…" : s;
}

function ReasonBadge({ reason }) {
  const meta = REASON_META[reason] ?? { label: reason, cls: "sal-badge-manual", dot: "#8f979b" };
  return (
    <span className={`sal-badge ${meta.cls}`}>
      <Circle size={6} fill={meta.dot} stroke="none" />
      {meta.label}
    </span>
  );
}

// --- KPI strip -----------------------------------------------------------

function KpiStrip({ stats }) {
  return (
    <div className="sal-kpi-row">
      <div className="sal-kpi" style={{ "--kpi-accent": "#e2a336" }}>
        <div className="sal-kpi-label">Adjustments today</div>
        <div className="sal-kpi-value">{stats.adjustments_today}</div>
        <div className="sal-kpi-sub">
          {stats.manual_today} manual · {stats.system_today} system
        </div>
      </div>
      <div className="sal-kpi" style={{ "--kpi-accent": "#5dcaa5" }}>
        <div className="sal-kpi-label">Net change (30d)</div>
        <div className={`sal-kpi-value ${stats.net_change_30d >= 0 ? "pos" : "neg"}`}>
          {stats.net_change_30d >= 0 ? "+" : ""}
          {stats.net_change_30d}
        </div>
        <div className="sal-kpi-sub">units across all variants</div>
      </div>
      <div className="sal-kpi" style={{ "--kpi-accent": "#c4552c" }}>
        <div className="sal-kpi-label">Damage / write-offs (30d)</div>
        <div className="sal-kpi-value neg">{stats.damage_total_30d}</div>
        <div className="sal-kpi-sub">{stats.damage_entries_30d} separate entries</div>
      </div>
      <div className="sal-kpi" style={{ "--kpi-accent": "#6b9bd1" }}>
        <div className="sal-kpi-label">Below reorder point</div>
        <div className="sal-kpi-value">{stats.below_reorder_count}</div>
        <div className="sal-kpi-sub">variants need restock</div>
      </div>
    </div>
  );
}

function NewAdjustmentModal({ variants, onClose, onRecorded }) {
  const [variantSearch, setVariantSearch] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(null);

  const { data, setData, post, processing, errors, setError, clearErrors, reset } = useForm({
    variant_id: "",
    reason: "",
    mode: "delta", // "count" | "delta" — only relevant for manual_count
    quantity: "",
    notes: "",
  });

  const matches = useMemo(() => {
    const q = variantSearch.trim().toLowerCase();
    if (!q) return variants;
    return variants.filter(
      (v) =>
        v.part.toLowerCase().includes(q) ||
        v.sku.toLowerCase().includes(q) ||
        (v.barcode ?? "").includes(q)
    );
  }, [variantSearch, variants]);

  const pickVariant = (v) => {
    setSelectedVariant(v);
    setData("variant_id", v.id);
    setVariantSearch(v.part);
    setShowOptions(false);
  };

  const selectReason = (reason) => {
    setData((prev) => ({
      ...prev,
      reason,
      mode: reason === "manual_count" ? "count" : "delta",
      quantity: "",
    }));
  };

  const preview = useMemo(() => {
    if (!selectedVariant || data.quantity === "") return null;
    const current = selectedVariant.qty;
    let delta, result;
    if (data.mode === "count") {
      result = parseInt(data.quantity, 10);
      delta = result - current;
    } else {
      delta = data.reason === "damage" ? -Math.abs(parseInt(data.quantity, 10)) : parseInt(data.quantity, 10);
      result = current + delta;
    }
    if (isNaN(delta)) return null;
    return { current, delta, result };
  }, [selectedVariant, data.quantity, data.mode, data.reason]);

  const notesRequired = data.reason === "damage";
  const quantityLabel =
    data.reason === "manual_count"
      ? data.mode === "count"
        ? "Counted quantity"
        : "Adjust by (+/-)"
      : data.reason === "damage"
      ? "Units to remove"
      : "Units to add back";

  const submit = () => {
    clearErrors();
    let hasError = false;

    // Validate reason against allowed manual reasons
    if (!MANUAL_REASONS.includes(data.reason)) {
      setError("reason", "That reason cannot be recorded from this form.");
      hasError = true;
    }

    // Validate notes for damage write-offs
    if (data.reason === "damage" && data.notes.trim() === "") {
      setError("notes", "Notes are required for damage write-offs.");
      hasError = true;
    }

    if (hasError) return;

    post(route("inventory.stock-adjustments.store"), {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onRecorded?.();
        onClose();
      },
    });
  };

  return (
    <div className="sal-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Head title="Stock Adjustment Ledger"/>
      <div className="sal-modal">
        <div className="sal-modal-head">
          <span>New adjustment</span>
          <button type="button" className="sal-icon-btn" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>
        <div className="sal-modal-sub">Manual adjustments are logged with your name and timestamp automatically.</div>

        <div className="sal-form">
          <div className="sal-field" style={{ position: "relative" }}>
            <label>Part / variant</label>
            <input
              className="sal-input"
              placeholder="Search by name, SKU, or barcode…"
              value={variantSearch}
              onFocus={() => setShowOptions(true)}
              onChange={(e) => {
                setVariantSearch(e.target.value);
                setShowOptions(true);
              }}
            />
            {showOptions && (
              <div className="sal-variant-options">
                {matches.length === 0 ? (
                  <div className="sal-variant-empty">No matches</div>
                ) : (
                  matches.map((v) => (
                    <div key={v.id} className="sal-variant-opt" onClick={() => pickVariant(v)}>
                      <div className="sal-variant-opt-name">{v.part}</div>
                      <div className="sal-variant-opt-sku">{v.sku}</div>
                    </div>
                  ))
                )}
              </div>
            )}
            {errors.variant_id && <div className="sal-field-error">{errors.variant_id}</div>}
          </div>

          {selectedVariant && (
            <div className="sal-current-stock">
              <span>
                On hand: <b>{selectedVariant.qty}</b>
              </span>
              <span>
                Reorder point: <b>{selectedVariant.reorder}</b>
              </span>
            </div>
          )}

          <div className="sal-field">
            <label>Reason</label>
            <div className="sal-reason-select">
              {MANUAL_REASONS.map((reason) => (
                <div
                  key={reason}
                  className={`sal-reason-opt sal-reason-${reason}${data.reason === reason ? " is-active" : ""}`}
                  onClick={() => selectReason(reason)}
                >
                  {REASON_META[reason].label}
                </div>
              ))}
            </div>
            {errors.reason && <div className="sal-field-error">{errors.reason}</div>}
          </div>

          {data.reason === "manual_count" && (
            <div className="sal-field">
              <label>Entry mode</label>
              <div className="sal-mode-toggle">
                <button
                  type="button"
                  className={`sal-mode-btn${data.mode === "count" ? " is-active" : ""}`}
                  onClick={() => setData("mode", "count")}
                >
                  Set counted quantity
                </button>
                <button
                  type="button"
                  className={`sal-mode-btn${data.mode === "delta" ? " is-active" : ""}`}
                  onClick={() => setData("mode", "delta")}
                >
                  Adjust by amount
                </button>
              </div>
            </div>
          )}

          {data.reason && (
            <div className="sal-field">
              <label>{quantityLabel}</label>
              <input
                className="sal-input"
                type="number"
                placeholder="0"
                value={data.quantity}
                onChange={(e) => setData("quantity", e.target.value)}
              />
              {errors.quantity && <div className="sal-field-error">{errors.quantity}</div>}
            </div>
          )}

          {preview && (
            <div className="sal-preview">
              <b>{preview.current}</b>
              <span className="sal-preview-arrow">
                → {preview.delta > 0 ? "+" : ""}
                {preview.delta} →
              </span>
              <b>{preview.result}</b>
            </div>
          )}

          <div className="sal-field">
            <label>
              Notes {notesRequired && <span className="sal-required">*</span>}
            </label>
            <textarea
              className="sal-input sal-textarea"
              placeholder="What happened? (e.g. shelf recount after inventory day, box damaged in storage…)"
              value={data.notes}
              onChange={(e) => setData("notes", e.target.value)}
            />
            {errors.notes && <div className="sal-field-error">{errors.notes}</div>}
          </div>

          <div className="sal-form-actions">
            <button type="button" onClick={onClose} className="sal-btn-ghost">
              Cancel
            </button>
            <button type="button" onClick={submit} className="sal-btn-primary" disabled={processing}>
              {processing ? "Recording…" : "Record adjustment"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
// --- Drill-in Drawer -----------------------------------------------------

function VariantDrawer({ variantId, onClose }) {
  const [loading, setLoading] = useState(true);
  const [variant, setVariant] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    axios
      .get(route("inventory.stock-adjustments.variant-history", variantId))
      .then(({ data }) => {
        if (cancelled) return;
        setVariant(data.variant);
        setHistory(data.history);
      })
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [variantId]);

  return (
    <>
      <div className="sal-drawer-backdrop" onClick={onClose} />
      <div className="sal-drawer">
        <div className="sal-drawer-head">
          <div>
            <div className="sal-drawer-title">{variant?.part ?? "Loading…"}</div>
            <div className="sal-drawer-sku">{variant?.sku ?? ""}</div>
          </div>
          <button type="button" className="sal-icon-btn" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        {loading ? (
          <div className="sal-drawer-loading">
            <Loader2 size={18} className="sal-spin" />
          </div>
        ) : (
          <>
            <div className="sal-drawer-stats">
              <div className="sal-drawer-stat">
                <div className="sal-drawer-stat-label">On hand</div>
                <div className="sal-drawer-stat-value">{variant.qty}</div>
              </div>
              <div className="sal-drawer-stat">
                <div className="sal-drawer-stat-label">Reorder point</div>
                <div className="sal-drawer-stat-value">{variant.reorder}</div>
              </div>
            </div>
            <div className="sal-drawer-history-label">Full history</div>
            <div>
              {history.map((e) => (
                <div className="sal-drawer-row" key={e.id}>
                  <div className="sal-drawer-row-left">
                    <span className="sal-drawer-row-date">{fmtDate(e.created_at)}</span>
                    <ReasonBadge reason={e.reason} />
                  </div>
                  <span className={`sal-change ${e.change > 0 ? "pos" : "neg"}`}>
                    {e.change > 0 ? "+" : ""}
                    {e.change}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}

// --- Page ---------------------------------------------------------

export default function StockAdjustmentLedger(props) {
  const ledger = props.ledger ?? {
    data: [],
    total: 0,
    current_page: 1,
    last_page: 1,
    prev_page_url: null,
    next_page_url: null,
  };
  const variants = props.variants ?? [];
  const causers = props.causers ?? [];
  const stats = props.stats ?? {
    adjustments_today: 0,
    manual_today: 0,
    system_today: 0,
    net_change_30d: 0,
    damage_total_30d: 0,
    damage_entries_30d: 0,
    below_reorder_count: 0,
  };
  const filters = props.filters ?? {};

  const [search, setSearch] = useState(filters.q ?? "");
  const [activeReasons, setActiveReasons] = useState(
    new Set(filters.reasons?.length ? filters.reasons : Object.keys(REASON_META))
  );
  const [userFilter, setUserFilter] = useState(filters.user_id ?? "");
  const [dateFilter, setDateFilter] = useState(filters.date_range ?? "30d");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [drawerVariantId, setDrawerVariantId] = useState(null);

  const searchDebounce = useRef(null);

  // Any change to a filter re-visits the index route server-side;
  // preserveState keeps scroll/modal state intact across the round trip.
  const applyFilters = (overrides = {}) => {
    router.get(
      route("inventory.stock-adjustments.index"),
      {
        q: search,
        reasons: Array.from(activeReasons),
        user_id: userFilter,
        date_range: dateFilter,
        ...overrides,
      },
      { preserveState: true, preserveScroll: true, replace: true, only: ["ledger", "stats", "filters"] }
    );
  };

  const onSearchChange = (value) => {
    setSearch(value);
    clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => applyFilters({ q: value }), 350);
  };

  const toggleReason = (key) => {
    setActiveReasons((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      applyFilters({ reasons: Array.from(next) });
      return next;
    });
  };

  const onUserFilterChange = (value) => {
    setUserFilter(value);
    applyFilters({ user_id: value });
  };

  const onDateFilterChange = (value) => {
    setDateFilter(value);
    applyFilters({ date_range: value });
  };

  const goToPage = (url) => {
    if (!url) return;
    router.get(url, {}, { preserveState: true, preserveScroll: true, only: ["ledger", "stats", "filters"] });
  };

  const rows = ledger.data ?? [];
  const netChangeShown = rows.reduce((s, e) => s + e.change, 0);

  return (
    <div className="sal-root">
      <style>{`
        .sal-root {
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
        .sal-root * { box-sizing: border-box; }

        .sal-header { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 22px; gap: 16px; flex-wrap: wrap; }
        .sal-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .sal-title { font-family: 'Oswald', sans-serif; font-weight: 600; font-size: 24px; text-transform: uppercase; letter-spacing: 0.02em; }
        .sal-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }

        .sal-btn-primary {
          display: inline-flex; align-items: center; gap: 7px; background: var(--amber); color: #201803; border: none;
          font-weight: 600; font-size: 12.5px; padding: 0 16px; height: 40px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .sal-btn-primary:hover { filter: brightness(1.06); }
        .sal-btn-primary:disabled { opacity: 0.6; cursor: default; }
        .sal-btn-ghost {
          background: transparent; border: 1px solid var(--border); color: var(--text-muted); font-size: 12.5px;
          padding: 0 12px; height: 36px; cursor: pointer; border-radius: 6px; font-family: 'Inter', sans-serif;
        }
        .sal-btn-ghost:hover { color: var(--text); border-color: var(--amber-dim); }
        .sal-btn-ghost:disabled { opacity: 0.4; cursor: default; }

        .sal-kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
        .sal-kpi { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; position: relative; overflow: hidden; }
        .sal-kpi::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--kpi-accent, var(--amber)); }
        .sal-kpi-label { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-bottom: 8px; font-weight: 600; }
        .sal-kpi-value { font-family: 'JetBrains Mono', monospace; font-size: 22px; font-weight: 700; color: var(--text); }
        .sal-kpi-value.pos { color: var(--green); }
        .sal-kpi-value.neg { color: var(--rust); }
        .sal-kpi-sub { font-size: 11px; color: var(--text-muted); margin-top: 4px; }

        .sal-toolbar { display: flex; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; align-items: center; }
        .sal-search { flex: 1; min-width: 240px; display: flex; align-items: center; gap: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: 6px; padding: 0 12px; height: 38px; }
        .sal-search svg { flex-shrink: 0; color: var(--text-muted); }
        .sal-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 13px; font-family: 'Inter', sans-serif; }
        .sal-search input::placeholder { color: var(--text-muted); }

        .sal-reason-chips { display: flex; gap: 6px; flex-wrap: wrap; }
        .sal-chip {
          font-size: 11.5px; font-family: 'Inter', sans-serif; padding: 0 11px; height: 38px; border-radius: 6px;
          border: 1px solid var(--border); background: var(--surface); color: var(--text-muted); cursor: pointer;
          display: inline-flex; align-items: center; gap: 6px;
        }
        .sal-chip.is-active { color: var(--text); border-color: var(--amber-dim); background: var(--surface-raised); }

        .sal-select { height: 38px; background: var(--surface); border: 1px solid var(--border); border-radius: 6px; color: var(--text-muted); font-size: 12.5px; padding: 0 10px; font-family: 'Inter', sans-serif; }

        .sal-explainer {
          display: flex; align-items: flex-start; gap: 9px; background: rgba(226,163,54,0.08); border: 1px solid rgba(226,163,54,0.22);
          color: var(--text-muted); border-radius: 8px; padding: 10px 13px; font-size: 12px; line-height: 1.5; margin-bottom: 16px;
        }
        .sal-explainer svg { flex-shrink: 0; margin-top: 1px; color: var(--amber); }
        .sal-explainer b { color: var(--text); }

        .sal-table-wrap { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: auto; }
        table.sal-table { border-collapse: collapse; width: 100%; font-size: 12.5px; }
        table.sal-table thead th { text-align: left; padding: 10px 14px; font-weight: 500; font-size: 11px; color: var(--text-muted); border-bottom: 1px solid var(--border); background: var(--surface-raised); white-space: nowrap; }
        table.sal-table thead th.num { text-align: right; }
        table.sal-table tbody td { padding: 11px 14px; border-bottom: 1px solid var(--border); vertical-align: middle; }
        table.sal-table tbody td.num { text-align: right; font-family: 'JetBrains Mono', monospace; }
        table.sal-table tbody tr:last-child td { border-bottom: none; }
        table.sal-table tbody tr { cursor: pointer; }
        table.sal-table tbody tr:hover { background: rgba(255,255,255,0.025); }

        .sal-datetime { font-family: 'JetBrains Mono', monospace; font-size: 11.5px; color: var(--text-muted); white-space: nowrap; }
        .sal-datetime-day { color: var(--text); }

        .sal-part-cell { display: flex; flex-direction: column; }
        .sal-part-name { font-weight: 500; }
        .sal-part-sku { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; color: var(--text-muted); margin-top: 2px; }

        .sal-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; padding: 4px 9px; border-radius: 20px; white-space: nowrap; }
        .sal-badge-receipt, .sal-badge-return { background: rgba(93,202,165,0.12); color: var(--green); }
        .sal-badge-sale { background: rgba(107,155,209,0.12); color: var(--blue); }
        .sal-badge-manual { background: rgba(226,163,54,0.14); color: var(--amber); }
        .sal-badge-damage { background: rgba(196,85,44,0.14); color: var(--rust); }

        .sal-change { font-weight: 700; }
        .sal-change.pos { color: var(--green); }
        .sal-change.neg { color: var(--rust); }

        .sal-user { color: var(--text-muted); font-size: 12px; }
        .sal-user.system { font-style: italic; }
        .sal-notes { color: var(--text-muted); font-size: 11.5px; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: block; }

        .sal-empty { padding: 50px 20px; text-align: center; color: var(--text-muted); }
        .sal-empty-title { font-size: 13.5px; color: var(--text); margin: 8px 0 4px; }
        .sal-empty-sub { font-size: 12px; }

        .sal-footer-row { display: flex; align-items: center; justify-content: space-between; margin-top: 12px; font-size: 12px; color: var(--text-muted); flex-wrap: wrap; gap: 8px; }
        .sal-pager { display: flex; align-items: center; gap: 10px; }
        .sal-pager-btn { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text-muted); cursor: pointer; }
        .sal-pager-btn:hover:not(:disabled) { color: var(--text); border-color: var(--amber-dim); }
        .sal-pager-btn:disabled { opacity: 0.35; cursor: default; }

        .sal-modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 50; }
        .sal-modal { width: 100%; max-width: 460px; background: var(--surface-raised); border: 1px solid var(--border); border-radius: 10px; padding: 20px; max-height: 90vh; overflow-y: auto; }
        .sal-modal-head { display: flex; align-items: center; justify-content: space-between; font-size: 14px; font-weight: 600; margin-bottom: 4px; }
        .sal-modal-sub { font-size: 12px; color: var(--text-muted); margin-bottom: 16px; }
        .sal-icon-btn { background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 6px; border-radius: 5px; display: inline-flex; }
        .sal-icon-btn:hover { color: var(--text); background: var(--surface); }

        .sal-form { display: flex; flex-direction: column; gap: 14px; }
        .sal-field label { display: block; font-size: 12px; color: var(--text-muted); margin-bottom: 5px; }
        .sal-input { width: 100%; height: 38px; background: var(--surface); border: 1px solid var(--border); border-radius: 6px; color: var(--text); font-size: 13px; padding: 0 10px; font-family: 'Inter', sans-serif; }
        .sal-input:focus { outline: none; border-color: var(--amber-dim); }
        .sal-textarea { height: auto; padding: 9px 10px; resize: vertical; min-height: 64px; font-family: 'Inter', sans-serif; }
        .sal-field-error { color: var(--rust); font-size: 11px; margin-top: 5px; }

        .sal-variant-options { margin-top: 6px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); max-height: 160px; overflow-y: auto; }
        .sal-variant-empty { padding: 12px; font-size: 12px; color: var(--text-muted); }
        .sal-variant-opt { padding: 9px 12px; cursor: pointer; font-size: 12.5px; border-bottom: 1px solid var(--border); }
        .sal-variant-opt:last-child { border-bottom: none; }
        .sal-variant-opt:hover { background: var(--surface-raised); }
        .sal-variant-opt-name { font-weight: 500; }
        .sal-variant-opt-sku { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; color: var(--text-muted); margin-top: 2px; }

        .sal-mode-toggle { display: inline-flex; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 3px; gap: 3px; width: 100%; }
        .sal-mode-btn { flex: 1; background: transparent; border: none; color: var(--text-muted); font-size: 12px; font-weight: 500; padding: 8px 10px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif; }
        .sal-mode-btn.is-active { background: var(--amber); color: #201803; }

        .sal-reason-select { display: flex; gap: 8px; flex-wrap: wrap; }
        .sal-reason-opt { flex: 1; min-width: 100px; border: 1px solid var(--border); background: var(--surface); color: var(--text-muted); border-radius: 8px; padding: 10px 8px; text-align: center; font-size: 11.5px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif; }
        .sal-reason-opt.is-active.sal-reason-damage { border-color: var(--rust); color: var(--rust); background: rgba(196,85,44,0.1); }
        .sal-reason-opt.is-active.sal-reason-manual_count { border-color: var(--amber-dim); color: var(--amber); background: rgba(226,163,54,0.1); }
        .sal-reason-opt.is-active.sal-reason-return { border-color: var(--green); color: var(--green); background: rgba(93,202,165,0.1); }

        .sal-current-stock { display: flex; justify-content: space-between; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; font-size: 12px; color: var(--text-muted); }
        .sal-current-stock b { color: var(--text); font-family: 'JetBrains Mono', monospace; }

        .sal-preview { display: flex; align-items: center; justify-content: center; gap: 10px; font-family: 'JetBrains Mono', monospace; font-size: 13px; color: var(--text-muted); background: var(--surface-sunken); border: 1px dashed var(--border); border-radius: 8px; padding: 10px; }
        .sal-preview-arrow { color: var(--amber); }
        .sal-preview b { color: var(--text); font-size: 15px; }

        .sal-form-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
        .sal-required { color: var(--rust); }

        .sal-drawer-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 45; }
        .sal-drawer { position: fixed; top: 0; right: 0; bottom: 0; width: 380px; max-width: 92vw; background: var(--surface-raised); border-left: 1px solid var(--border); z-index: 46; padding: 20px; overflow-y: auto; }
        .sal-drawer-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
        .sal-drawer-title { font-family: 'Oswald', sans-serif; font-size: 16px; font-weight: 600; text-transform: uppercase; }
        .sal-drawer-sku { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); margin-top: 4px; }
        .sal-drawer-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 18px; }
        .sal-drawer-stat { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; }
        .sal-drawer-stat-label { font-size: 10px; text-transform: uppercase; color: var(--text-muted); margin-bottom: 4px; }
        .sal-drawer-stat-value { font-family: 'JetBrains Mono', monospace; font-size: 17px; font-weight: 700; }
        .sal-drawer-history-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); margin-bottom: 8px; }
        .sal-drawer-row { display: flex; justify-content: space-between; align-items: center; padding: 9px 0; border-bottom: 1px solid var(--border); }
        .sal-drawer-row:last-child { border-bottom: none; }
        .sal-drawer-row-left { display: flex; flex-direction: column; gap: 4px; }
        .sal-drawer-row-date { font-size: 11px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; }
        .sal-drawer-loading { display: flex; align-items: center; justify-content: center; padding: 40px 0; color: var(--text-muted); }
        .sal-spin { animation: sal-spin 0.8s linear infinite; }
        @keyframes sal-spin { to { transform: rotate(360deg); } }

        @media (max-width: 900px) {
          .sal-kpi-row { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>

      <div className="sal-header">
        <div>
          <div className="sal-eyebrow">INVENTORY · LEDGER</div>
          <div className="sal-title">Stock adjustment ledger</div>
          <div className="sal-subtitle">{ledger.total} entries logged</div>
        </div>
        <button type="button" className="sal-btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={14} /> New adjustment
        </button>
      </div>

      <KpiStrip stats={stats} />

      <div className="sal-toolbar">
        <div className="sal-search">
          <Search size={15} />
          <input
            placeholder="Search part, SKU, or barcode…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <select className="sal-select" value={userFilter} onChange={(e) => onUserFilterChange(e.target.value)}>
          <option value="">All users</option>
          {causers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
          <option value="system">System</option>
        </select>
        <select className="sal-select" value={dateFilter} onChange={(e) => onDateFilterChange(e.target.value)}>
          <option value="30d">Last 30 days</option>
          <option value="7d">Last 7 days</option>
          <option value="today">Today</option>
          <option value="all">All time</option>
        </select>
      </div>

      <div className="sal-toolbar" style={{ marginTop: -4 }}>
        <div className="sal-reason-chips">
          {Object.entries(REASON_META).map(([key, meta]) => (
            <button
              type="button"
              key={key}
              className={`sal-chip${activeReasons.has(key) ? " is-active" : ""}`}
              onClick={() => toggleReason(key)}
            >
              <Circle size={6} fill={meta.dot} stroke="none" />
              {meta.label}
            </button>
          ))}
        </div>
      </div>

      <div className="sal-explainer">
        <Info size={14} />
        <span>
          This is an append-only ledger — entries are never edited or deleted. <b>Purchase receipt</b> and{" "}
          <b>POS sale</b> rows are written automatically by their owning modules; only <b>Manual count</b>,{" "}
          <b>Damage</b>, and <b>Return</b> can be entered here. Click a row to see that variant's full history.
        </span>
      </div>

      <div className="sal-table-wrap">
        {rows.length === 0 ? (
          <div className="sal-empty">
            <Search size={26} />
            <div className="sal-empty-title">No adjustments match your filters</div>
            <div className="sal-empty-sub">Try clearing the search box, reason filter, or widening the date range.</div>
          </div>
        ) : (
          <table className="sal-table">
            <thead>
              <tr>
                <th>Date &amp; time</th>
                <th>Part &amp; variant</th>
                <th>Reason</th>
                <th className="num">Change</th>
                <th className="num">Balance after</th>
                <th>User</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} onClick={() => setDrawerVariantId(e.variant_id)}>
                  <td className="sal-datetime">{fmtDate(e.created_at)}</td>
                  <td>
                    <div className="sal-part-cell">
                      <span className="sal-part-name">{e.part_name}</span>
                      <span className="sal-part-sku">{e.sku}</span>
                    </div>
                  </td>
                  <td>
                    <ReasonBadge reason={e.reason} />
                  </td>
                  <td className={`num sal-change ${e.change > 0 ? "pos" : "neg"}`}>
                    {e.change > 0 ? "+" : ""}
                    {e.change}
                  </td>
                  <td className="num">{e.after}</td>
                  <td className={`sal-user${!e.user_name ? " system" : ""}`}>{e.user_name || "System"}</td>
                  <td>
                    <span className="sal-notes" title={e.notes || ""}>
                      {e.notes ? truncate(e.notes, 34) : "—"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="sal-footer-row">
        <span>
          {rows.length} shown of {ledger.total} · net {netChangeShown >= 0 ? "+" : ""}
          {netChangeShown} units in view
        </span>
        <div className="sal-pager">
          <span>
            Page {ledger.current_page} of {ledger.last_page}
          </span>
          <button
            type="button"
            className="sal-pager-btn"
            disabled={ledger.current_page <= 1}
            onClick={() => goToPage(ledger.prev_page_url)}
            aria-label="Previous page"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className="sal-pager-btn"
            disabled={ledger.current_page >= ledger.last_page}
            onClick={() => goToPage(ledger.next_page_url)}
            aria-label="Next page"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {isModalOpen && (
        <NewAdjustmentModal
          variants={variants}
          onClose={() => setIsModalOpen(false)}
          onRecorded={() => applyFilters()}
        />
      )}
      {drawerVariantId && <VariantDrawer variantId={drawerVariantId} onClose={() => setDrawerVariantId(null)} />}
    </div>
  );
}

StockAdjustmentLedger.layout = (page) => <AdminLayout children={page} />;