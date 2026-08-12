import React, { useMemo, useState } from "react";
import { usePage, router, Head } from "@inertiajs/react";
import {
  Gauge,
  Wallet,
  ClipboardList,
  PackageSearch,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Building2,
  CalendarClock,
  ChevronDown,
  Truck,
  Undo2,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// EXECUTIVE DASHBOARD
//
// Live data — `dashboard` comes from AnalyticsAndReportingController::
// executive_dashboard() via Inertia props (built by
// AnalyticsAndReportingServices::executiveDashboard()). Same dark/amber
// theme + component vocabulary as ReturnToVendor / SupplierDirectory /
// GoodsReceipt.
// ---------------------------------------------------------------------

const RANGES = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "qtd", label: "This quarter" },
  { key: "ytd", label: "Year to date" },
];

// Used only if the `dashboard` prop is ever missing entirely (e.g. hitting
// this component outside the real route) so the page doesn't crash.
const EMPTY_DASHBOARD = {
  range: "30d",
  range_label: "—",
  kpis: {
    revenue: 0,
    revenue_delta: 0,
    orders_fulfilled: 0,
    orders_delta: 0,
    open_pos: 0,
    open_pos_delta: 0,
    low_stock: 0,
    low_stock_delta: 0,
  },
  revenue_trend: [],
  trend_labels: [],
  categories: [],
  top_parts: [],
  activity: [],
};

const peso = (n) => `₱${Number(n ?? 0).toLocaleString("en-PH")}`;
const pesoShort = (n) => {
  const v = Number(n ?? 0);
  if (v >= 1000000) return `₱${(v / 1000000).toFixed(2)}M`;
  if (v >= 1000) return `₱${(v / 1000).toFixed(0)}K`;
  return peso(v);
};

const ACTIVITY_ICON = {
  truck: Truck,
  return: Undo2,
  alert: AlertTriangle,
  approve: ShieldCheck,
};

function Delta({ value }) {
  const positive = value >= 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`exd-delta ${positive ? "is-up" : "is-down"}`}>
      <Icon size={12} />
      {Math.abs(value)}%
    </span>
  );
}

function KpiCard({ icon: Icon, label, value, delta, deltaSuffix }) {
  return (
    <div className="exd-kpi">
      <div className="exd-kpi-top">
        <div className="exd-kpi-icon">
          <Icon size={15} />
        </div>
        {delta !== undefined && <Delta value={delta} />}
      </div>
      <div className="exd-kpi-value">{value}</div>
      <div className="exd-kpi-label">{label}{deltaSuffix ? ` ${deltaSuffix}` : ""}</div>
    </div>
  );
}

function TrendChart({ values, labels }) {
  if (!values.length) {
    return <div className="exd-trend exd-empty">No sales in this window yet.</div>;
  }

  const max = Math.max(...values, 1);
  return (
    <div className="exd-trend">
      <div className="exd-trend-bars">
        {values.map((v, i) => (
          <div key={i} className="exd-trend-col">
            <div className="exd-trend-bar-track">
              <div
                className={`exd-trend-bar ${i === values.length - 1 ? "is-current" : ""}`}
                style={{ height: `${(v / max) * 100}%` }}
              />
            </div>
            <span className="exd-trend-label">{labels[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ExecutiveDashboard() {
  const { dashboard } = usePage().props ?? {};
  const d = dashboard ?? EMPTY_DASHBOARD;

  const [range, setRange] = useState(d.range ?? "30d");
  const [rangeOpen, setRangeOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const categoryMax = useMemo(
    () => (d.categories.length ? Math.max(...d.categories.map((c) => c.share)) : 1),
    [d.categories]
  );

  function selectRange(key) {
    if (key === range) {
      setRangeOpen(false);
      return;
    }

    setRange(key);
    setRangeOpen(false);
    setLoading(true);

    router.get(
      window.location.pathname,
      { range: key },
      {
        preserveState: true,
        preserveScroll: true,
        replace: true,
        only: ["dashboard"],
        onFinish: () => setLoading(false),
      }
    );
  }

  return (
    <div className="exd-root">
      <Head title="Executive Dashboard"/>
      <div className="exd-header">
        <div>
          <div className="exd-eyebrow">ANALYTICS &amp; REPORTING / EXECUTIVE DASHBOARD</div>
          <h1 className="exd-title">Executive Dashboard</h1>
          <p className="exd-subtitle">
            Performance snapshot for <b>{d.range_label}</b>
          </p>
        </div>
        <div className="exd-range">
          <button
            type="button"
            className={`exd-range-btn ${loading ? "is-loading" : ""}`}
            onClick={() => setRangeOpen((o) => !o)}
            disabled={loading}
          >
            <CalendarClock size={14} />
            {loading ? "Loading…" : RANGES.find((r) => r.key === range)?.label}
            <ChevronDown size={14} />
          </button>
          {rangeOpen && (
            <div className="exd-range-menu">
              {RANGES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  className={`exd-range-item ${range === r.key ? "is-active" : ""}`}
                  onClick={() => selectRange(r.key)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="exd-kpi-row">
        <KpiCard icon={Wallet} label="Revenue" value={pesoShort(d.kpis.revenue)} delta={d.kpis.revenue_delta} />
        <KpiCard icon={ClipboardList} label="Orders fulfilled" value={d.kpis.orders_fulfilled} delta={d.kpis.orders_delta} />
        <KpiCard icon={Truck} label="Open purchase orders" value={d.kpis.open_pos} delta={d.kpis.open_pos_delta} />
        <KpiCard icon={PackageSearch} label="Items low on stock" value={d.kpis.low_stock} delta={d.kpis.low_stock_delta} deltaSuffix="vs last period" />
      </div>

      <div className="exd-layout">
        <div className="exd-panel exd-panel-trend">
          <div className="exd-panel-head">
            <div className="exd-panel-title">
              <TrendingUp size={14} />
              Revenue trend
            </div>
            <span className="exd-panel-sub">Weekly, last 12 weeks</span>
          </div>
          <TrendChart values={d.revenue_trend} labels={d.trend_labels} />
        </div>

        <div className="exd-panel exd-panel-categories">
          <div className="exd-panel-head">
            <div className="exd-panel-title">
              <Gauge size={14} />
              Spend by category
            </div>
          </div>
          <div className="exd-cat-list">
            {!d.categories.length && <div className="exd-empty">No category sales in this window yet.</div>}
            {d.categories.map((c) => (
              <div key={c.name} className="exd-cat-row">
                <div className="exd-cat-top">
                  <span className="exd-cat-name">{c.name}</span>
                  <span className="exd-cat-value">{pesoShort(c.value)}</span>
                </div>
                <div className="exd-cat-track">
                  <div className="exd-cat-fill" style={{ width: `${(c.share / categoryMax) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="exd-layout exd-layout-secondary">
        <div className="exd-panel">
          <div className="exd-panel-head">
            <div className="exd-panel-title">
              <PackageSearch size={14} />
              Top moving parts
            </div>
          </div>
          <table className="exd-table">
            <thead>
              <tr>
                <th>Part</th>
                <th className="exd-num">Units</th>
                <th className="exd-num">Value</th>
              </tr>
            </thead>
            <tbody>
              {!d.top_parts.length && (
                <tr>
                  <td colSpan={3} className="exd-empty">No parts sold in this window yet.</td>
                </tr>
              )}
              {d.top_parts.map((p) => (
                <tr key={p.sku}>
                  <td>
                    <div className="exd-part-name">{p.part_name}</div>
                    <div className="exd-part-sku">{p.sku}</div>
                  </td>
                  <td className="exd-num">{p.units.toLocaleString("en-PH")}</td>
                  <td className="exd-num">{peso(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="exd-panel">
          <div className="exd-panel-head">
            <div className="exd-panel-title">
              <Building2 size={14} />
              Recent activity
            </div>
          </div>
          <div className="exd-activity">
            {!d.activity.length && <div className="exd-empty">No recent activity.</div>}
            {d.activity.map((a, idx) => {
              const Icon = ACTIVITY_ICON[a.icon] ?? Truck;
              return (
                <div key={idx} className="exd-activity-row">
                  <div className={`exd-activity-icon exd-activity-${a.icon}`}>
                    <Icon size={13} />
                  </div>
                  <div className="exd-activity-body">
                    <div className="exd-activity-text">{a.text}</div>
                    <div className="exd-activity-time">{a.time}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        .exd-root {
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
        .exd-root * { box-sizing: border-box; }

        .exd-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
        .exd-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .exd-title { font-size: 22px; font-weight: 700; margin: 0; }
        .exd-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }
        .exd-subtitle b { color: var(--amber); }

        .exd-range { position: relative; }
        .exd-range-btn {
          display: inline-flex; align-items: center; gap: 8px; background: var(--surface); border: 1px solid var(--border);
          color: var(--text); font-weight: 600; font-size: 12.5px; padding: 0 14px; height: 38px; border-radius: 6px;
          cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .exd-range-btn:hover { background: var(--surface-raised); }
        .exd-range-btn.is-loading { opacity: 0.6; cursor: default; }
        .exd-empty { font-size: 12.5px; color: var(--text-muted); padding: 12px 2px; }
        .exd-range-menu {
          position: absolute; top: 44px; right: 0; background: var(--surface-raised); border: 1px solid var(--border);
          border-radius: 8px; padding: 6px; display: flex; flex-direction: column; gap: 2px; min-width: 160px; z-index: 10;
          box-shadow: 0 12px 30px rgba(0,0,0,0.4);
        }
        .exd-range-item {
          text-align: left; background: transparent; border: none; color: var(--text-muted); font-size: 12.5px;
          padding: 8px 10px; border-radius: 5px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .exd-range-item:hover { background: var(--surface-sunken); color: var(--text); }
        .exd-range-item.is-active { color: var(--amber); background: var(--surface-sunken); }

        .exd-kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
        .exd-kpi { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 16px; }
        .exd-kpi-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
        .exd-kpi-icon { width: 30px; height: 30px; border-radius: 7px; background: var(--surface-sunken); color: var(--amber); display: flex; align-items: center; justify-content: center; }
        .exd-delta { display: inline-flex; align-items: center; gap: 2px; font-size: 11px; font-weight: 700; }
        .exd-delta.is-up { color: var(--green); }
        .exd-delta.is-down { color: var(--red); }
        .exd-kpi-value { font-size: 22px; font-weight: 700; line-height: 1.2; }
        .exd-kpi-label { font-size: 11.5px; color: var(--text-muted); margin-top: 3px; }

        .exd-layout { display: grid; grid-template-columns: 1.4fr 1fr; gap: 16px; align-items: stretch; margin-bottom: 16px; }
        .exd-layout-secondary { grid-template-columns: 1fr 1fr; }
        .exd-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }
        .exd-panel-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; border-bottom: 1px solid var(--border); }
        .exd-panel-title { display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 600; color: var(--text); }
        .exd-panel-title svg { color: var(--amber); }
        .exd-panel-sub { font-size: 11px; color: var(--text-muted); }

        .exd-trend { padding: 20px 18px 16px; }
        .exd-trend-bars { display: flex; align-items: flex-end; gap: 8px; height: 160px; }
        .exd-trend-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; height: 100%; }
        .exd-trend-bar-track { flex: 1; width: 100%; display: flex; align-items: flex-end; }
        .exd-trend-bar { width: 100%; background: var(--amber-dim); border-radius: 4px 4px 0 0; min-height: 4px; }
        .exd-trend-bar.is-current { background: var(--amber); }
        .exd-trend-label { font-size: 10px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; }

        .exd-cat-list { padding: 16px 18px; display: flex; flex-direction: column; gap: 14px; }
        .exd-cat-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
        .exd-cat-name { font-size: 12.5px; }
        .exd-cat-value { font-size: 12px; font-family: 'JetBrains Mono', monospace; color: var(--text-muted); }
        .exd-cat-track { height: 6px; border-radius: 100px; background: var(--surface-sunken); overflow: hidden; }
        .exd-cat-fill { height: 100%; background: var(--sky); border-radius: 100px; }

        .exd-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .exd-table th { text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--text-muted); font-weight: 600; padding: 12px 18px 8px; }
        .exd-table th.exd-num { text-align: right; }
        .exd-table td { padding: 10px 18px; border-top: 1px solid var(--border); }
        .exd-table td.exd-num { text-align: right; font-family: 'JetBrains Mono', monospace; }
        .exd-part-name { font-weight: 600; }
        .exd-part-sku { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); margin-top: 2px; }

        .exd-activity { padding: 6px 18px 16px; display: flex; flex-direction: column; }
        .exd-activity-row { display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--border); }
        .exd-activity-row:last-child { border-bottom: none; }
        .exd-activity-icon { width: 26px; height: 26px; border-radius: 7px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: var(--surface-sunken); color: var(--sky); }
        .exd-activity-truck { color: var(--sky); }
        .exd-activity-return { color: var(--rust); }
        .exd-activity-alert { color: var(--red); }
        .exd-activity-approve { color: var(--green); }
        .exd-activity-text { font-size: 12.5px; line-height: 1.4; }
        .exd-activity-time { font-size: 11px; color: var(--text-muted); margin-top: 2px; }

        @media (max-width: 980px) {
          .exd-layout, .exd-layout-secondary { grid-template-columns: 1fr; }
          .exd-kpi-row { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </div>
  );
}

ExecutiveDashboard.layout = (page) => <AdminLayout children={page} />;