import React, { useMemo, useState } from "react";
import { Head, usePage } from "@inertiajs/react";
import {
  Search,
  TrendingUp,
  ArrowDownCircle,
  ArrowUpCircle,
  ArrowLeftRight,
  SlidersHorizontal,
  Building2,
  Calendar,
  PackageSearch,
  Filter,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// MOVEMENT ANALYSIS
//
// Live data — `movements` and `trend` come from AnalyticsAndReporting
// Controller::movement_analysis() via AnalyticsAndReportingServices::
// movementAnalysis(). Same dark/amber theme as ReturnToVendor /
// SupplierDirectory / GoodsReceipt.
// ---------------------------------------------------------------------

const TYPE_META = {
  in: { label: "Stock in", tone: "green", icon: ArrowDownCircle },
  out: { label: "Stock out", tone: "red", icon: ArrowUpCircle },
  transfer: { label: "Transfer", tone: "sky", icon: ArrowLeftRight },
  adjustment: { label: "Adjustment", tone: "amber", icon: SlidersHorizontal },
};

// The current schema has no warehouse dimension (Stock isn't scoped to a
// location), so every live row comes back as "Main Warehouse" and this
// filter is effectively a no-op until multi-warehouse support exists.
const WAREHOUSES = ["All warehouses", "Main Warehouse"];

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "—";

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="mva-stat">
      <div className={`mva-stat-icon ${tone ?? ""}`}>
        <Icon size={15} />
      </div>
      <div>
        <div className="mva-stat-value">{value}</div>
        <div className="mva-stat-label">{label}</div>
      </div>
    </div>
  );
}

function TypeTag({ type }) {
  const meta = TYPE_META[type] ?? { label: type, tone: "muted", icon: ArrowLeftRight };
  const Icon = meta.icon;
  return (
    <span className={`mva-tag mva-tag-${meta.tone}`}>
      <Icon size={12} />
      {meta.label}
    </span>
  );
}

function MiniTrend({ values }) {
  if (!values.length) {
    return <div className="mva-mini-trend mva-empty-inline">No movement in this window.</div>;
  }

  const max = Math.max(...values, 1);
  return (
    <div className="mva-mini-trend">
      {values.map((v, i) => (
        <div key={i} className="mva-mini-bar-track">
          <div className="mva-mini-bar" style={{ height: `${(v / max) * 100}%` }} />
        </div>
      ))}
    </div>
  );
}

export default function MovementAnalysis() {
  const { movements = [], trend = [] } = usePage().props ?? {};
  const list = movements ?? [];
  const trendData = trend ?? [];

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [warehouse, setWarehouse] = useState(WAREHOUSES[0]);

  const filtered = useMemo(() => {
    return list.filter((m) => {
      const q = search.trim().toLowerCase();
      if (q && !(m.part_name.toLowerCase().includes(q) || m.sku.toLowerCase().includes(q) || m.reference.toLowerCase().includes(q))) {
        return false;
      }
      if (typeFilter !== "all" && m.type !== typeFilter) return false;
      if (warehouse !== WAREHOUSES[0] && m.warehouse !== warehouse) return false;
      return true;
    });
  }, [list, search, typeFilter, warehouse]);

  const stats = useMemo(() => {
    const totalIn = list.filter((m) => m.type === "in").reduce((s, m) => s + m.qty, 0);
    const totalOut = list.filter((m) => m.type === "out").reduce((s, m) => s + m.qty, 0);
    return {
      totalIn,
      totalOut,
      net: totalIn - totalOut,
      transactions: list.length,
    };
  }, [list]);

  return (
    <div className="mva-root">
      <Head title="Movement Analysis"/>
      <div className="mva-header">
        <div>
          <div className="mva-eyebrow">ANALYTICS &amp; REPORTING / MOVEMENT ANALYSIS</div>
          <h1 className="mva-title">Movement Analysis</h1>
          <p className="mva-subtitle">
            <b>{stats.transactions}</b> transactions logged across all warehouses
          </p>
        </div>
      </div>

      <div className="mva-stats-row">
        <StatCard icon={ArrowDownCircle} label="Total stock in" value={stats.totalIn.toLocaleString("en-PH")} tone="mva-tone-green" />
        <StatCard icon={ArrowUpCircle} label="Total stock out" value={stats.totalOut.toLocaleString("en-PH")} tone="mva-tone-red" />
        <StatCard icon={TrendingUp} label="Net change" value={`${stats.net >= 0 ? "+" : ""}${stats.net.toLocaleString("en-PH")}`} tone="mva-tone-amber" />
        <StatCard icon={PackageSearch} label="Transactions" value={stats.transactions} />
      </div>

      <div className="mva-trend-panel">
        <div className="mva-panel-head">
          <div className="mva-panel-title">
            <TrendingUp size={14} />
            Movement volume, last 14 days
          </div>
        </div>
        <MiniTrend values={trendData} />
      </div>

      <div className="mva-panel">
        <div className="mva-toolbar">
          <div className="mva-search">
            <Search size={14} />
            <input
              placeholder="Search part, SKU, or reference…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="mva-filter-row">
            {[
              { key: "all", label: "All types" },
              { key: "in", label: "Stock in" },
              { key: "out", label: "Stock out" },
              { key: "transfer", label: "Transfer" },
              { key: "adjustment", label: "Adjustment" },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                className={`mva-filter-chip ${typeFilter === f.key ? "is-active" : ""}`}
                onClick={() => setTypeFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="mva-warehouse-select">
            <Building2 size={13} />
            <select value={warehouse} onChange={(e) => setWarehouse(e.target.value)}>
              {WAREHOUSES.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>
        </div>

        <table className="mva-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Part</th>
              <th>Type</th>
              <th className="mva-num">Qty</th>
              <th>Warehouse</th>
              <th>Reference</th>
              <th className="mva-num">Balance after</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className="mva-empty">
                    <Filter size={20} />
                    <div className="mva-empty-title">No movements match your filters</div>
                    <div className="mva-empty-sub">Try a different search, type, or warehouse.</div>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id}>
                  <td className="mva-date">
                    <Calendar size={11} />
                    {formatDate(m.date)}
                  </td>
                  <td>
                    <div className="mva-part-name">{m.part_name}</div>
                    <div className="mva-part-sku">{m.sku}</div>
                  </td>
                  <td>
                    <TypeTag type={m.type} />
                  </td>
                  <td className="mva-num">
                    <span className={m.type === "out" ? "mva-qty-out" : m.type === "in" ? "mva-qty-in" : ""}>
                      {m.type === "out" ? "-" : m.type === "in" ? "+" : m.qty >= 0 ? "+" : ""}
                      {Math.abs(m.qty)}
                    </span>
                  </td>
                  <td className="mva-warehouse-cell">{m.warehouse}</td>
                  <td className="mva-reference">{m.reference}</td>
                  <td className="mva-num mva-balance">{m.balance_after}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <style>{`
        .mva-root {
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
        .mva-root * { box-sizing: border-box; }

        .mva-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
        .mva-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .mva-title { font-size: 22px; font-weight: 700; margin: 0; }
        .mva-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }
        .mva-subtitle b { color: var(--amber); }

        .mva-stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
        .mva-stat { display: flex; align-items: center; gap: 10px; background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
        .mva-stat-icon { width: 30px; height: 30px; border-radius: 7px; background: var(--surface-sunken); color: var(--amber); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .mva-stat-icon.mva-tone-green { color: var(--green); }
        .mva-stat-icon.mva-tone-red { color: var(--red); }
        .mva-stat-icon.mva-tone-amber { color: var(--amber); }
        .mva-stat-value { font-size: 18px; font-weight: 700; line-height: 1.2; }
        .mva-stat-label { font-size: 11px; color: var(--text-muted); margin-top: 1px; }

        .mva-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }
        .mva-trend-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; margin-bottom: 16px; }
        .mva-panel-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; border-bottom: 1px solid var(--border); }
        .mva-panel-title { display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 600; }
        .mva-panel-title svg { color: var(--amber); }

        .mva-mini-trend { display: flex; align-items: flex-end; gap: 5px; height: 70px; padding: 16px 18px 14px; }
        .mva-empty-inline { align-items: center; justify-content: center; color: var(--text-muted); font-size: 12.5px; }
        .mva-mini-bar-track { flex: 1; height: 100%; display: flex; align-items: flex-end; }
        .mva-mini-bar { width: 100%; background: var(--sky); opacity: 0.85; border-radius: 3px 3px 0 0; min-height: 3px; }

        .mva-toolbar { display: flex; align-items: center; gap: 10px; padding: 14px 16px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
        .mva-search { display: flex; align-items: center; gap: 8px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 0 10px; height: 36px; min-width: 220px; flex: 1; }
        .mva-search svg { color: var(--text-muted); flex-shrink: 0; }
        .mva-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 13px; font-family: 'Inter', sans-serif; }

        .mva-filter-row { display: flex; gap: 6px; flex-wrap: wrap; }
        .mva-filter-chip {
          font-size: 11.5px; padding: 0 11px; height: 30px; border-radius: 6px; border: 1px solid var(--border);
          background: transparent; color: var(--text-muted); cursor: pointer; font-family: 'Inter', sans-serif; white-space: nowrap;
        }
        .mva-filter-chip.is-active { color: var(--text); border-color: var(--amber-dim); background: var(--surface-raised); }

        .mva-warehouse-select {
          display: flex; align-items: center; gap: 6px; background: var(--surface-sunken); border: 1px solid var(--border);
          border-radius: 6px; padding: 0 10px; height: 30px; color: var(--text-muted);
        }
        .mva-warehouse-select select {
          background: transparent; border: none; outline: none; color: var(--text); font-size: 11.5px; font-family: 'Inter', sans-serif;
        }
        .mva-warehouse-select select option { background: var(--surface-raised); color: var(--text); }

        .mva-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .mva-table th { text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--text-muted); font-weight: 600; padding: 12px 16px; border-bottom: 1px solid var(--border); }
        .mva-table th.mva-num { text-align: right; }
        .mva-table td { padding: 11px 16px; border-bottom: 1px solid var(--border); vertical-align: middle; }
        .mva-table tr:last-child td { border-bottom: none; }
        .mva-table td.mva-num { text-align: right; font-family: 'JetBrains Mono', monospace; }

        .mva-date { display: flex; align-items: center; gap: 6px; color: var(--text-muted); white-space: nowrap; }
        .mva-part-name { font-weight: 600; }
        .mva-part-sku { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); margin-top: 2px; }
        .mva-warehouse-cell { color: var(--text-muted); font-size: 12px; }
        .mva-reference { font-family: 'JetBrains Mono', monospace; font-size: 11.5px; color: var(--text-muted); }
        .mva-qty-in { color: var(--green); font-weight: 600; }
        .mva-qty-out { color: var(--red); font-weight: 600; }
        .mva-balance { color: var(--text); font-weight: 600; }

        .mva-tag { display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px; font-weight: 600; padding: 3px 9px; border-radius: 100px; white-space: nowrap; }
        .mva-tag-green { background: rgba(124, 184, 138, 0.15); color: var(--green); }
        .mva-tag-red { background: rgba(217, 105, 95, 0.15); color: var(--red); }
        .mva-tag-sky { background: rgba(111, 168, 201, 0.15); color: var(--sky); }
        .mva-tag-amber { background: rgba(226, 163, 54, 0.15); color: var(--amber); }
        .mva-tag-muted { background: var(--surface-sunken); color: var(--text-muted); border: 1px solid var(--border); }

        .mva-empty { padding: 40px 16px; text-align: center; color: var(--text-muted); font-size: 12.5px; }
        .mva-empty svg { margin-bottom: 10px; opacity: 0.6; }
        .mva-empty-title { font-size: 13px; color: var(--text); margin-bottom: 4px; }
        .mva-empty-sub { font-size: 12px; }

        @media (max-width: 900px) {
          .mva-stats-row { grid-template-columns: repeat(2, 1fr); }
          .mva-table { display: block; overflow-x: auto; }
        }
      `}</style>
    </div>
  );
}

MovementAnalysis.layout = (page) => <AdminLayout children={page} />;