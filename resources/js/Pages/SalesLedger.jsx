import React, { useEffect, useMemo, useState } from "react";
import { usePage, router, Head } from "@inertiajs/react";
import {
  Search,
  Table,
  Wallet,
  User,
  CalendarClock,
  Ban,
  FileText,
  CheckCircle2,
  XCircle,
  Receipt,
  CreditCard,
  Banknote,
  Smartphone,
  Undo2,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// SALES LEDGER
//
// Backed by AnalyticsAndReportingServices::salesLedger(). Each row is a
// real Sale (POS transaction) — OR number, cashier, payment method,
// line items, and any SalesReturn filed against it. There's no
// customer/invoice/AR concept in this schema, so this isn't an
// accounts-receivable view: sales are settled at time of transaction,
// and refunds show up as returns against the original sale.
// ---------------------------------------------------------------------

const STATUS_META = {
  completed: { label: "Completed", tone: "complete", icon: CheckCircle2 },
  voided: { label: "Voided", tone: "danger", icon: XCircle },
};

const PAYMENT_META = {
  cash: { label: "Cash", icon: Banknote },
  card: { label: "Card", icon: CreditCard },
  gcash: { label: "GCash", icon: Smartphone },
};

const PERIODS = [
  { key: 7, label: "7 days" },
  { key: 30, label: "30 days" },
  { key: 90, label: "90 days" },
  { key: 365, label: "1 year" },
];

const peso = (n) => `₱${Number(n ?? 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) : "—";

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="sld-stat">
      <div className={`sld-stat-icon ${tone ?? ""}`}>
        <Icon size={15} />
      </div>
      <div>
        <div className="sld-stat-value">{value}</div>
        <div className="sld-stat-label">{label}</div>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const meta = STATUS_META[status] ?? { label: status, tone: "muted", icon: Receipt };
  const Icon = meta.icon;
  return (
    <span className={`sld-pill sld-pill-${meta.tone}`}>
      <Icon size={11} />
      {meta.label}
    </span>
  );
}

function PaymentTag({ method }) {
  const meta = PAYMENT_META[method] ?? { label: method ?? "—", icon: Wallet };
  const Icon = meta.icon;
  return (
    <span className="sld-payment-tag">
      <Icon size={11} />
      {meta.label}
    </span>
  );
}

export default function SalesLedgers() {
  const { ledgers = [], stats = {}, days = 90 } = usePage().props ?? {};

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(ledgers[0]?.id ?? null);
  const [loadingPeriod, setLoadingPeriod] = useState(false);

  useEffect(() => {
    if (ledgers.length && !ledgers.some((l) => l.id === selectedId)) {
      setSelectedId(ledgers[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ledgers]);

  const filtered = useMemo(() => {
    return ledgers.filter((l) => {
      const q = search.trim().toLowerCase();
      if (
        q &&
        !(
          (l.or_number ?? "").toLowerCase().includes(q) ||
          (l.cashier_name ?? "").toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      return true;
    });
  }, [ledgers, search, statusFilter]);

  const selected = ledgers.find((l) => l.id === selectedId) ?? filtered[0];

  const changePeriod = (d) => {
    setLoadingPeriod(true);
    router.reload({
      data: { days: d },
      only: ["ledgers", "stats", "days"],
      preserveScroll: true,
      preserveState: true,
      onFinish: () => setLoadingPeriod(false),
    });
  };

  return (
    <div className="sld-root">
      <Head title="Sales Ledger"/>
      <div className="sld-header">
        <div>
          <div className="sld-eyebrow">ANALYTICS &amp; REPORTING / SALES LEDGER</div>
          <h1 className="sld-title">Sales Ledger</h1>
          <p className="sld-subtitle">
            <b>{ledgers.length}</b> transactions · last <b>{days}</b> days
          </p>
        </div>
        <div className="sld-period-row">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`sld-filter-chip ${Number(days) === p.key ? "is-active" : ""}`}
              onClick={() => changePeriod(p.key)}
              disabled={loadingPeriod}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="sld-stats-row">
        <StatCard icon={Wallet} label="Total sales" value={peso(stats.total_sales)} />
        <StatCard icon={Receipt} label="Transactions" value={stats.transaction_count ?? 0} tone="sld-tone-green" />
        <StatCard icon={XCircle} label="Voided" value={stats.voided_count ?? 0} tone="sld-tone-danger" />
        <StatCard icon={Undo2} label="Refunded" value={peso(stats.total_refunded)} tone="sld-tone-warn" />
      </div>

      <div className="sld-layout">
        <div className="sld-panel">
          <div className="sld-panel-head">
            <div className="sld-search">
              <Search size={14} />
              <input
                placeholder="Search OR # or cashier…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="sld-filter-row">
              {[
                { key: "all", label: "All" },
                { key: "completed", label: "Completed" },
                { key: "voided", label: "Voided" },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`sld-filter-chip ${statusFilter === f.key ? "is-active" : ""}`}
                  onClick={() => setStatusFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="sld-list">
            {filtered.length === 0 ? (
              <div className="sld-empty">
                <Search size={22} />
                <div className="sld-empty-title">No transactions match your filters</div>
                <div className="sld-empty-sub">Try a different search, status, or period.</div>
              </div>
            ) : (
              filtered.map((l) => (
                <div
                  key={l.id}
                  className={`sld-row ${selected?.id === l.id ? "is-selected" : ""}`}
                  onClick={() => setSelectedId(l.id)}
                >
                  <div className="sld-row-top">
                    <span className="sld-row-number">{l.or_number}</span>
                    <StatusPill status={l.status} />
                  </div>
                  <div className="sld-row-meta">
                    <User size={11} />
                    {l.cashier_name}
                  </div>
                  <div className="sld-row-bottom">
                    <span className="sld-row-date">{formatDate(l.date)}</span>
                    <span className="sld-row-value">{peso(l.total)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="sld-panel">
          {!selected ? (
            <div className="sld-empty">
              <Ban size={22} />
              <div className="sld-empty-title">Select a transaction</div>
              <div className="sld-empty-sub">Pick a record on the left to view its ledger.</div>
            </div>
          ) : (
            <>
              <div className="sld-detail-head">
                <div>
                  <div className="sld-detail-kicker">
                    <FileText size={12} />
                    Sales transaction
                  </div>
                  <div className="sld-detail-number">{selected.or_number}</div>
                  <div className="sld-detail-customer">
                    <User size={12} />
                    {selected.cashier_name}
                  </div>
                </div>
                <div className="sld-detail-head-right">
                  <StatusPill status={selected.status} />
                  <PaymentTag method={selected.payment_method} />
                </div>
              </div>

              <div className="sld-detail-meta">
                <div className="sld-meta-item">
                  <span className="sld-meta-label">Date</span>
                  <span className="sld-meta-value">
                    <CalendarClock size={12} />
                    {formatDate(selected.date)} {selected.time ? `· ${selected.time}` : ""}
                  </span>
                </div>
                <div className="sld-meta-item">
                  <span className="sld-meta-label">Discount</span>
                  <span className="sld-meta-value">{peso(selected.discount_amount)}</span>
                </div>
                <div className="sld-meta-item">
                  <span className="sld-meta-label">Tax</span>
                  <span className="sld-meta-value">{peso(selected.tax_amount)}</span>
                </div>
                <div className="sld-meta-item">
                  <span className="sld-meta-label">Total</span>
                  <span className="sld-meta-value sld-balance-clear">{peso(selected.total)}</span>
                </div>
              </div>

              {selected.payment_method === "cash" && (
                <div className="sld-detail-meta sld-detail-meta-secondary">
                  <div className="sld-meta-item">
                    <span className="sld-meta-label">Tendered</span>
                    <span className="sld-meta-value">{peso(selected.amount_tendered)}</span>
                  </div>
                  <div className="sld-meta-item">
                    <span className="sld-meta-label">Change</span>
                    <span className="sld-meta-value">{peso(selected.change_amount)}</span>
                  </div>
                </div>
              )}

              <div className="sld-items-section">
                <div className="sld-items-title">
                  <Table size={12} />
                  Line items
                </div>
                <table className="sld-items-table">
                  <thead>
                    <tr>
                      <th>Part</th>
                      <th className="sld-num">Qty</th>
                      <th className="sld-num">Unit price</th>
                      <th className="sld-num">Line total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="sld-part-name">{item.part_name}</div>
                          <div className="sld-part-sku">{item.sku}</div>
                        </td>
                        <td className="sld-num">{item.qty}</td>
                        <td className="sld-num">{peso(item.unit_price)}</td>
                        <td className="sld-num">{peso(item.line_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={3} className="sld-total-label">Subtotal</td>
                      <td className="sld-num sld-total-value">{peso(selected.subtotal)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="sld-payments-section">
                <div className="sld-items-title">
                  <Undo2 size={12} />
                  Returns &amp; refunds
                </div>
                {selected.returns.length === 0 ? (
                  <div className="sld-no-payments">No returns filed against this transaction.</div>
                ) : (
                  <div className="sld-payments-list">
                    {selected.returns.map((r) => (
                      <div key={r.id} className="sld-return-card">
                        <div className="sld-payment-row">
                          <span className="sld-payment-amount">{peso(r.refund_amount)}</span>
                          <span className="sld-payment-method">
                            {r.rma_number} · {r.refund_method?.replace("_", " ")}
                          </span>
                          <span className="sld-payment-date">{formatDate(r.date)}</span>
                        </div>
                        {r.items.length > 0 && (
                          <div className="sld-return-items">
                            {r.items.map((ri, idx) => (
                              <div key={idx} className="sld-return-item-row">
                                <span>{ri.part_name} × {ri.qty}</span>
                                <span className="sld-return-item-reason">{ri.reason?.replace("_", " ")}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        .sld-root {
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
        .sld-root * { box-sizing: border-box; }

        .sld-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
        .sld-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .sld-title { font-size: 22px; font-weight: 700; margin: 0; }
        .sld-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }
        .sld-subtitle b { color: var(--amber); }
        .sld-period-row { display: flex; gap: 6px; flex-wrap: wrap; }

        .sld-stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
        .sld-stat { display: flex; align-items: center; gap: 10px; background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
        .sld-stat-icon { width: 30px; height: 30px; border-radius: 7px; background: var(--surface-sunken); color: var(--amber); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .sld-stat-icon.sld-tone-warn { color: var(--amber); }
        .sld-stat-icon.sld-tone-green { color: var(--green); }
        .sld-stat-icon.sld-tone-danger { color: var(--red); }
        .sld-stat-value { font-size: 18px; font-weight: 700; line-height: 1.2; }
        .sld-stat-label { font-size: 11px; color: var(--text-muted); margin-top: 1px; }

        .sld-layout { display: grid; grid-template-columns: 400px 1fr; gap: 16px; align-items: start; }
        .sld-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }

        .sld-panel-head { padding: 14px 16px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
        .sld-search { display: flex; align-items: center; gap: 8px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 0 10px; height: 36px; }
        .sld-search svg { color: var(--text-muted); flex-shrink: 0; }
        .sld-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 13px; font-family: 'Inter', sans-serif; }
        .sld-filter-row { display: flex; gap: 6px; flex-wrap: wrap; }
        .sld-filter-chip {
          font-size: 11.5px; padding: 0 11px; height: 30px; border-radius: 6px; border: 1px solid var(--border);
          background: transparent; color: var(--text-muted); cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .sld-filter-chip:disabled { opacity: 0.5; cursor: default; }
        .sld-filter-chip.is-active { color: var(--text); border-color: var(--amber-dim); background: var(--surface-raised); }

        .sld-list { max-height: 620px; overflow-y: auto; }
        .sld-row { padding: 13px 16px; border-bottom: 1px solid var(--border); cursor: pointer; display: flex; flex-direction: column; gap: 7px; }
        .sld-row:hover { background: var(--surface-raised); }
        .sld-row.is-selected { background: var(--surface-raised); box-shadow: inset 2px 0 0 var(--amber); }

        .sld-row-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .sld-row-number { font-family: 'JetBrains Mono', monospace; font-size: 12.5px; font-weight: 600; }
        .sld-row-meta { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--text-muted); }
        .sld-row-bottom { display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: var(--text-muted); }
        .sld-row-value { font-family: 'JetBrains Mono', monospace; color: var(--text); }

        .sld-pill { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 100px; white-space: nowrap; }
        .sld-pill-muted { background: var(--surface-sunken); color: var(--text-muted); border: 1px solid var(--border); }
        .sld-pill-complete { background: rgba(124, 184, 138, 0.15); color: var(--green); }
        .sld-pill-danger { background: rgba(217, 105, 95, 0.15); color: var(--red); }

        .sld-payment-tag { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; color: var(--text-muted); background: var(--surface-sunken); border: 1px solid var(--border); padding: 2px 8px; border-radius: 100px; }

        .sld-empty { padding: 48px 16px; text-align: center; color: var(--text-muted); font-size: 12.5px; }
        .sld-empty svg { margin-bottom: 10px; opacity: 0.6; }
        .sld-empty-title { font-size: 13px; color: var(--text); margin-bottom: 4px; }
        .sld-empty-sub { font-size: 12px; }

        .sld-detail-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 18px 20px; border-bottom: 1px solid var(--border); gap: 12px; }
        .sld-detail-head-right { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
        .sld-detail-kicker { display: flex; align-items: center; gap: 6px; font-family: 'JetBrains Mono', monospace; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted); }
        .sld-detail-number { font-family: 'JetBrains Mono', monospace; font-size: 19px; font-weight: 700; margin-top: 4px; }
        .sld-detail-customer { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-muted); margin-top: 4px; }

        .sld-detail-meta { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 1px solid var(--border); }
        .sld-detail-meta-secondary { grid-template-columns: repeat(2, 1fr); background: var(--surface-sunken); }
        .sld-meta-item { padding: 14px 16px; border-right: 1px solid var(--border); display: flex; flex-direction: column; gap: 4px; }
        .sld-meta-item:last-child { border-right: none; }
        .sld-meta-label { font-size: 10.5px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.03em; }
        .sld-meta-value { font-size: 13.5px; font-weight: 600; display: flex; align-items: center; gap: 5px; }
        .sld-balance-due { color: var(--amber); }
        .sld-balance-clear { color: var(--green); }

        .sld-items-section { padding: 16px 20px; }
        .sld-items-title { display: flex; align-items: center; gap: 6px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); font-weight: 600; margin-bottom: 10px; }
        .sld-items-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .sld-items-table th { text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--text-muted); font-weight: 600; padding: 0 10px 8px; border-bottom: 1px solid var(--border); }
        .sld-items-table th.sld-num { text-align: right; }
        .sld-items-table td { padding: 10px; border-bottom: 1px solid var(--border); }
        .sld-items-table td.sld-num { text-align: right; font-family: 'JetBrains Mono', monospace; }
        .sld-items-table tfoot td { border-bottom: none; border-top: 1px solid var(--border); padding-top: 12px; }
        .sld-total-label { text-align: right; font-weight: 600; color: var(--text-muted); font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.03em; }
        .sld-total-value { font-weight: 700; font-size: 14px; }
        .sld-part-name { font-weight: 600; }
        .sld-part-sku { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); margin-top: 2px; }

        .sld-payments-section { padding: 0 20px 20px; }
        .sld-no-payments { font-size: 12.5px; color: var(--text-muted); background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 8px; padding: 12px; }
        .sld-payments-list { display: flex; flex-direction: column; gap: 8px; }
        .sld-return-card { background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
        .sld-payment-row {
          display: flex; align-items: center; gap: 12px; font-size: 12.5px;
          padding: 10px 12px;
        }
        .sld-payment-amount { font-family: 'JetBrains Mono', monospace; font-weight: 700; color: var(--red); }
        .sld-payment-method { flex: 1; color: var(--text-muted); text-transform: capitalize; }
        .sld-payment-date { color: var(--text-muted); font-size: 11.5px; }
        .sld-return-items { border-top: 1px solid var(--border); padding: 8px 12px; display: flex; flex-direction: column; gap: 4px; }
        .sld-return-item-row { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; color: var(--text-muted); }
        .sld-return-item-reason { text-transform: capitalize; color: var(--amber); font-size: 10.5px; }

        @media (max-width: 900px) {
          .sld-layout { grid-template-columns: 1fr; }
          .sld-stats-row { grid-template-columns: repeat(2, 1fr); }
          .sld-detail-meta { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>
    </div>
  );
}

SalesLedgers.layout = (page) => <AdminLayout children={page} />;