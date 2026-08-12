import React, { useEffect, useMemo, useState } from "react";
import { Head, router, usePage } from "@inertiajs/react";
import {
  Search,
  BellRing,
  Building2,
  Wallet,
  Ban,
  PackageX,
  AlertTriangle,
  AlertOctagon,
  Clock3,
  CheckCircle2,
  ClipboardPlus,
  History,
  ChevronRight,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// REORDER & LOW STOCK ALERTS
//
// Live data — `alerts` comes from AnalyticsAndReportingController::
// low_stock_alerts() via AnalyticsAndReportingServices::
// reorderLowStockAlerts(). Same dark/amber theme + list/detail
// vocabulary as ReturnToVendor.
// ---------------------------------------------------------------------

const URGENCY_META = {
  critical: { label: "Critical", tone: "danger", icon: AlertOctagon },
  low: { label: "Low stock", tone: "warn", icon: AlertTriangle },
  watch: { label: "Watch", tone: "sky", icon: Clock3 },
};

const peso = (n) => `₱${Number(n ?? 0).toLocaleString("en-PH")}`;
const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "—";

const stockRatio = (a) => Math.min(1, a.on_hand / a.reorder_point);

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="rla-stat">
      <div className={`rla-stat-icon ${tone ?? ""}`}>
        <Icon size={15} />
      </div>
      <div>
        <div className="rla-stat-value">{value}</div>
        <div className="rla-stat-label">{label}</div>
      </div>
    </div>
  );
}

function UrgencyPill({ urgency }) {
  const meta = URGENCY_META[urgency] ?? { label: urgency, tone: "muted" };
  const Icon = meta.icon ?? AlertTriangle;
  return (
    <span className={`rla-pill rla-pill-${meta.tone}`}>
      <Icon size={11} />
      {meta.label}
    </span>
  );
}

export default function ReorderLowStockAlerts() {
  const { alerts = [] } = usePage().props ?? {};
  const list = alerts ?? [];

  const [search, setSearch] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(list[0]?.id ?? null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (list.length && !list.some((a) => a.id === selectedId)) {
      setSelectedId(list[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);

  const filtered = useMemo(() => {
    return list.filter((a) => {
      const q = search.trim().toLowerCase();
      if (q && !(a.part_name.toLowerCase().includes(q) || a.sku.toLowerCase().includes(q))) return false;
      if (urgencyFilter !== "all" && a.urgency !== urgencyFilter) return false;
      return true;
    });
  }, [list, search, urgencyFilter]);

  const selected = list.find((a) => a.id === selectedId) ?? filtered[0];

  const stats = {
    total: list.length,
    critical: list.filter((a) => a.urgency === "critical").length,
    low: list.filter((a) => a.urgency === "low").length,
    valueAtRisk: list.reduce((s, a) => s + a.suggested_qty * a.unit_cost, 0),
  };

  const createPO = () => {
    if (!selected || submitting) return;
    setSubmitting(true);
    router.post(
      route("procurement.purchase-orders.store-from-alert", selected.id),
      { quantity: selected.suggested_qty },
      { preserveScroll: true, onFinish: () => setSubmitting(false) }
    );
  };

  return (
    <div className="rla-root">
      <Head title="Low Stock Alerts"/>
      <div className="rla-header">
        <div>
          <div className="rla-eyebrow">ANALYTICS &amp; REPORTING / REORDER &amp; LOW STOCK ALERTS</div>
          <h1 className="rla-title">Reorder &amp; Low Stock Alerts</h1>
          <p className="rla-subtitle">
            <b>{stats.critical}</b> critical · <b>{stats.total}</b> items flagged
          </p>
        </div>
      </div>

      <div className="rla-stats-row">
        <StatCard icon={BellRing} label="Total alerts" value={stats.total} />
        <StatCard icon={AlertOctagon} label="Critical" value={stats.critical} tone="rla-tone-danger" />
        <StatCard icon={AlertTriangle} label="Low stock" value={stats.low} tone="rla-tone-warn" />
        <StatCard icon={Wallet} label="Suggested reorder value" value={peso(stats.valueAtRisk)} />
      </div>

      <div className="rla-layout">
        <div className="rla-panel">
          <div className="rla-panel-head">
            <div className="rla-search">
              <Search size={14} />
              <input placeholder="Search part or SKU…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="rla-filter-row">
              {[
                { key: "all", label: "All" },
                { key: "critical", label: "Critical" },
                { key: "low", label: "Low stock" },
                { key: "watch", label: "Watch" },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`rla-filter-chip ${urgencyFilter === f.key ? "is-active" : ""}`}
                  onClick={() => setUrgencyFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rla-list">
            {list.length === 0 ? (
              <div className="rla-empty">
                <CheckCircle2 size={22} />
                <div className="rla-empty-title">All stock levels look healthy</div>
                <div className="rla-empty-sub">Nothing is at or near its reorder point right now.</div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="rla-empty">
                <Search size={22} />
                <div className="rla-empty-title">No alerts match your filters</div>
                <div className="rla-empty-sub">Try a different search or urgency.</div>
              </div>
            ) : (
              filtered.map((a) => (
                <div
                  key={a.id}
                  className={`rla-row ${selected?.id === a.id ? "is-selected" : ""}`}
                  onClick={() => setSelectedId(a.id)}
                >
                  <div className="rla-row-top">
                    <span className="rla-row-name">{a.part_name}</span>
                    <UrgencyPill urgency={a.urgency} />
                  </div>
                  <div className="rla-row-meta">
                    <span className="rla-row-sku">{a.sku}</span> · {a.supplier_name}
                  </div>
                  <div className="rla-row-stock">
                    <div className="rla-row-track">
                      <div
                        className={`rla-row-fill rla-fill-${URGENCY_META[a.urgency]?.tone ?? "muted"}`}
                        style={{ width: `${stockRatio(a) * 100}%` }}
                      />
                    </div>
                    <span className="rla-row-count">{a.on_hand} / {a.reorder_point} on hand</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rla-panel">
          {!selected ? (
            <div className="rla-empty">
              <Ban size={22} />
              <div className="rla-empty-title">Select an alert</div>
              <div className="rla-empty-sub">Pick a part on the left to view details.</div>
            </div>
          ) : (
            <>
              <div className="rla-detail-head">
                <div>
                  <div className="rla-detail-kicker">
                    <PackageX size={12} />
                    Stock alert
                  </div>
                  <div className="rla-detail-name">{selected.part_name}</div>
                  <div className="rla-detail-supplier">
                    <Building2 size={12} />
                    {selected.supplier_name}
                  </div>
                </div>
                <UrgencyPill urgency={selected.urgency} />
              </div>

              <div className="rla-detail-meta">
                <div className="rla-meta-item">
                  <span className="rla-meta-label">On hand</span>
                  <span className="rla-meta-value">{selected.on_hand} units</span>
                </div>
                <div className="rla-meta-item">
                  <span className="rla-meta-label">Reorder point</span>
                  <span className="rla-meta-value">{selected.reorder_point} units</span>
                </div>
                <div className="rla-meta-item">
                  <span className="rla-meta-label">Avg. daily usage</span>
                  <span className="rla-meta-value">{selected.avg_daily_usage} / day</span>
                </div>
                <div className="rla-meta-item">
                  <span className="rla-meta-label">Lead time</span>
                  <span className="rla-meta-value">{selected.lead_time_days} days</span>
                </div>
              </div>

              <div className="rla-suggest-block">
                <div className="rla-suggest-top">
                  <div>
                    <div className="rla-suggest-label">Suggested reorder quantity</div>
                    <div className="rla-suggest-qty">{selected.suggested_qty} units</div>
                  </div>
                  <div className="rla-suggest-cost">
                    <div className="rla-suggest-label">Estimated cost</div>
                    <div className="rla-suggest-value">{peso(selected.suggested_qty * selected.unit_cost)}</div>
                  </div>
                </div>
                <div className="rla-suggest-note">
                  Based on {selected.avg_daily_usage}/day usage and a {selected.lead_time_days}-day lead
                  time from {selected.supplier_name}. Last ordered {formatDate(selected.last_ordered)}.
                </div>
              </div>

              <div className="rla-history-section">
                <div className="rla-history-title">
                  <History size={12} />
                  Recent stock movement
                </div>
                <div className="rla-history-list">
                  {selected.history.map((h, idx) => (
                    <div key={idx} className="rla-history-row">
                      <span className={`rla-history-change ${h.change >= 0 ? "is-in" : "is-out"}`}>
                        {h.change >= 0 ? `+${h.change}` : h.change}
                      </span>
                      <span className="rla-history-note">{h.note}</span>
                      <span className="rla-history-date">{formatDate(h.date)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rla-action-bar">
                <div className="rla-action-hint">
                  <CheckCircle2 size={13} />
                  Creating a PO will pre-fill {selected.suggested_qty} units from {selected.supplier_name}.
                </div>
                <button type="button" className="rla-btn-primary" onClick={createPO} disabled={submitting}>
                  <ClipboardPlus size={14} />
                  {submitting ? "Creating…" : "Create Purchase Order"}
                  <ChevronRight size={14} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        .rla-root {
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
        .rla-root * { box-sizing: border-box; }

        .rla-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
        .rla-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .rla-title { font-size: 22px; font-weight: 700; margin: 0; }
        .rla-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }
        .rla-subtitle b { color: var(--amber); }

        .rla-stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
        .rla-stat { display: flex; align-items: center; gap: 10px; background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
        .rla-stat-icon { width: 30px; height: 30px; border-radius: 7px; background: var(--surface-sunken); color: var(--amber); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .rla-stat-icon.rla-tone-danger { color: var(--red); }
        .rla-stat-icon.rla-tone-warn { color: var(--amber); }
        .rla-stat-value { font-size: 18px; font-weight: 700; line-height: 1.2; }
        .rla-stat-label { font-size: 11px; color: var(--text-muted); margin-top: 1px; }

        .rla-layout { display: grid; grid-template-columns: 400px 1fr; gap: 16px; align-items: start; }
        .rla-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }

        .rla-panel-head { padding: 14px 16px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
        .rla-search { display: flex; align-items: center; gap: 8px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 0 10px; height: 36px; }
        .rla-search svg { color: var(--text-muted); flex-shrink: 0; }
        .rla-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 13px; font-family: 'Inter', sans-serif; }
        .rla-filter-row { display: flex; gap: 6px; flex-wrap: wrap; }
        .rla-filter-chip {
          font-size: 11.5px; padding: 0 11px; height: 30px; border-radius: 6px; border: 1px solid var(--border);
          background: transparent; color: var(--text-muted); cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rla-filter-chip.is-active { color: var(--text); border-color: var(--amber-dim); background: var(--surface-raised); }

        .rla-list { max-height: 620px; overflow-y: auto; }
        .rla-row { padding: 13px 16px; border-bottom: 1px solid var(--border); cursor: pointer; display: flex; flex-direction: column; gap: 8px; }
        .rla-row:hover { background: var(--surface-raised); }
        .rla-row.is-selected { background: var(--surface-raised); box-shadow: inset 2px 0 0 var(--amber); }

        .rla-row-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .rla-row-name { font-size: 12.5px; font-weight: 600; }
        .rla-row-meta { font-size: 11px; color: var(--text-muted); }
        .rla-row-sku { font-family: 'JetBrains Mono', monospace; }
        .rla-row-stock { display: flex; flex-direction: column; gap: 4px; }
        .rla-row-track { height: 5px; border-radius: 100px; background: var(--surface-sunken); overflow: hidden; }
        .rla-row-fill { height: 100%; border-radius: 100px; }
        .rla-fill-danger { background: var(--red); }
        .rla-fill-warn { background: var(--amber); }
        .rla-fill-sky { background: var(--sky); }
        .rla-row-count { font-size: 10.5px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; }

        .rla-pill { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 100px; white-space: nowrap; }
        .rla-pill-danger { background: rgba(217, 105, 95, 0.15); color: var(--red); }
        .rla-pill-warn { background: rgba(226, 163, 54, 0.15); color: var(--amber); }
        .rla-pill-sky { background: rgba(111, 168, 201, 0.15); color: var(--sky); }
        .rla-pill-muted { background: var(--surface-sunken); color: var(--text-muted); border: 1px solid var(--border); }

        .rla-empty { padding: 48px 16px; text-align: center; color: var(--text-muted); font-size: 12.5px; }
        .rla-empty svg { margin-bottom: 10px; opacity: 0.6; }
        .rla-empty-title { font-size: 13px; color: var(--text); margin-bottom: 4px; }
        .rla-empty-sub { font-size: 12px; }

        .rla-detail-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 18px 20px; border-bottom: 1px solid var(--border); gap: 12px; }
        .rla-detail-kicker { display: flex; align-items: center; gap: 6px; font-family: 'JetBrains Mono', monospace; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); }
        .rla-detail-name { font-size: 17px; font-weight: 700; margin-top: 4px; }
        .rla-detail-supplier { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-muted); margin-top: 4px; }

        .rla-detail-meta { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 1px solid var(--border); }
        .rla-meta-item { padding: 14px 18px; border-right: 1px solid var(--border); display: flex; flex-direction: column; gap: 4px; }
        .rla-meta-item:last-child { border-right: none; }
        .rla-meta-label { font-size: 10.5px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
        .rla-meta-value { font-size: 13.5px; font-weight: 600; }

        .rla-suggest-block { padding: 16px 20px; border-bottom: 1px solid var(--border); }
        .rla-suggest-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
        .rla-suggest-label { font-size: 10.5px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
        .rla-suggest-qty { font-size: 20px; font-weight: 700; color: var(--amber); margin-top: 2px; }
        .rla-suggest-cost { text-align: right; }
        .rla-suggest-value { font-size: 16px; font-weight: 700; font-family: 'JetBrains Mono', monospace; margin-top: 2px; }
        .rla-suggest-note { font-size: 12px; color: var(--text-muted); line-height: 1.5; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; }

        .rla-history-section { padding: 16px 20px; }
        .rla-history-title { display: flex; align-items: center; gap: 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--text-muted); font-weight: 600; margin-bottom: 10px; }
        .rla-history-list { display: flex; flex-direction: column; gap: 8px; }
        .rla-history-row { display: flex; align-items: center; gap: 10px; font-size: 12px; }
        .rla-history-change { font-family: 'JetBrains Mono', monospace; font-weight: 700; width: 44px; flex-shrink: 0; }
        .rla-history-change.is-in { color: var(--green); }
        .rla-history-change.is-out { color: var(--red); }
        .rla-history-note { flex: 1; color: var(--text); }
        .rla-history-date { color: var(--text-muted); font-size: 11px; flex-shrink: 0; }

        .rla-action-bar {
          padding: 14px 20px 20px; border-top: 1px solid var(--border);
          display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
        }
        .rla-action-hint { display: flex; align-items: center; gap: 7px; font-size: 12px; color: var(--text-muted); max-width: 380px; }
        .rla-action-hint svg { color: var(--green); flex-shrink: 0; }

        .rla-btn-primary {
          display: inline-flex; align-items: center; gap: 7px; background: var(--amber); color: #201803; border: none;
          font-weight: 600; font-size: 12.5px; padding: 0 16px; height: 38px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rla-btn-primary:hover { filter: brightness(1.06); }
        .rla-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

        @media (max-width: 900px) {
          .rla-layout { grid-template-columns: 1fr; }
          .rla-stats-row { grid-template-columns: repeat(2, 1fr); }
          .rla-detail-meta { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </div>
  );
}

ReorderLowStockAlerts.layout = (page) => <AdminLayout children={page} />;