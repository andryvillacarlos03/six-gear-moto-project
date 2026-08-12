import React, { useEffect, useRef, useState } from "react";
import { Head, router, usePage } from "@inertiajs/react";
import {
  ScrollText,
  Search,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  X,
  PlusCircle,
  Pencil,
  Trash2,
  ArrowRightLeft,
  UserCircle2,
  Boxes,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// SYSTEM LOGS
//
// Server-driven feed over the activity_log table (written by the
// Auditor helper from every service). Same dark/amber theme + component
// vocabulary as ExecutiveDashboard / ReturnToVendor / SupplierDirectory.
// ---------------------------------------------------------------------

const DATE_RANGES = [
  { key: "all", label: "All time" },
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
];

const EVENT_META = {
  created: { icon: PlusCircle, className: "is-created", label: "Created" },
  updated: { icon: Pencil, className: "is-updated", label: "Updated" },
  deleted: { icon: Trash2, className: "is-deleted", label: "Removed" },
  status_changed: { icon: ArrowRightLeft, className: "is-status", label: "Status Changed" },
};

const MOCK_LOGS = {
  data: [
    {
      id: 5,
      event: "status_changed",
      message: "Juan Cruz updated the status of a Return to Vendor — RTV-202608-0003",
      subject_type: "ReturnToVendor",
      causer_name: "Juan Cruz",
      created_at: new Date(Date.now() - 22 * 60000).toISOString(),
      changes: [{ field: "status", label: "Status", from: "Pending Approval", to: "Shipped" }],
    },
    {
      id: 4,
      event: "created",
      message: "Maria Santos created a Purchase Order — PO-20260811-004",
      subject_type: "PurchaseOrder",
      causer_name: "Maria Santos",
      created_at: new Date(Date.now() - 90 * 60000).toISOString(),
      changes: [],
    },
    {
      id: 3,
      event: "updated",
      message: "Juan Cruz updated a Part — Ceramic Brake Pad Set",
      subject_type: "Part",
      causer_name: "Juan Cruz",
      created_at: new Date(Date.now() - 5 * 3600000).toISOString(),
      changes: [{ field: "selling_price", label: "Selling Price", from: "₱1,120.00", to: "₱1,180.00" }],
    },
    {
      id: 2,
      event: "deleted",
      message: "System removed a Brand — Discontinued Line",
      subject_type: "Brand",
      causer_name: "System",
      created_at: new Date(Date.now() - 26 * 3600000).toISOString(),
      changes: [],
    },
  ],
  links: [],
  current_page: 1,
  last_page: 1,
  total: 4,
};

const MOCK_STATS = { total: 128, today: 6, created: 54, deleted: 9 };
const MOCK_FILTER_OPTIONS = {
  events: [
    { value: "created", label: "Created" },
    { value: "updated", label: "Updated" },
    { value: "deleted", label: "Removed" },
    { value: "status_changed", label: "Status Changed" },
  ],
  subjectTypes: [
    { value: "Part", label: "Part" },
    { value: "PurchaseOrder", label: "Purchase Order" },
    { value: "ReturnToVendor", label: "Return To Vendor" },
  ],
  causers: [
    { id: "1", name: "Juan Cruz" },
    { id: "2", name: "Maria Santos" },
  ],
};

function timeAgo(iso) {
  if (!iso) return "—";
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
}

function fullTimestamp(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="syl-stat">
      <div className="syl-stat-icon">
        <Icon size={15} />
      </div>
      <div>
        <div className="syl-stat-value">{value}</div>
        <div className="syl-stat-label">{label}</div>
      </div>
    </div>
  );
}

function Dropdown({ label, value, options, onChange, icon: Icon }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const active = options.find((o) => o.value === value);

  return (
    <div className="syl-dropdown" ref={ref}>
      <button type="button" className="syl-dropdown-btn" onClick={() => setOpen((o) => !o)}>
        {Icon && <Icon size={13} />}
        {active ? active.label : label}
        <ChevronDown size={13} />
      </button>
      {open && (
        <div className="syl-dropdown-menu">
          <button
            type="button"
            className={`syl-dropdown-item ${!value ? "is-active" : ""}`}
            onClick={() => {
              onChange(null);
              setOpen(false);
            }}
          >
            {label}
          </button>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              className={`syl-dropdown-item ${value === o.value ? "is-active" : ""}`}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function LogRow({ log }) {
  const [expanded, setExpanded] = useState(false);
  const meta = EVENT_META[log.event] ?? EVENT_META.updated;
  const Icon = meta.icon;
  const hasChanges = Array.isArray(log.changes) && log.changes.length > 0;

  return (
    <div className={`syl-row ${expanded ? "is-expanded" : ""}`}>
      <div
        className={`syl-row-main ${hasChanges ? "is-clickable" : ""}`}
        onClick={() => hasChanges && setExpanded((e) => !e)}
      >
        <div className={`syl-row-icon ${meta.className}`}>
          <Icon size={14} />
        </div>

        <div className="syl-row-body">
          <div className="syl-row-message">{log.message}</div>
          <div className="syl-row-meta">
            <span className={`syl-badge ${meta.className}`}>{meta.label}</span>
            {log.subject_type && <span className="syl-row-subject">{log.subject_type}</span>}
            <span className="syl-row-dot">•</span>
            <span className="syl-row-causer">
              <UserCircle2 size={11} />
              {log.causer_name}
            </span>
          </div>
        </div>

        <div className="syl-row-time" title={fullTimestamp(log.created_at)}>
          {timeAgo(log.created_at)}
        </div>

        {hasChanges && (
          <div className="syl-row-chevron">
            <ChevronRight size={15} />
          </div>
        )}
      </div>

      {expanded && hasChanges && (
        <div className="syl-row-changes">
          {log.changes.map((c) => (
            <div key={c.field} className="syl-change">
              <span className="syl-change-label">{c.label}</span>
              <span className="syl-change-from">{c.from}</span>
              <ArrowRightLeft size={11} className="syl-change-arrow" />
              <span className="syl-change-to">{c.to}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SystemLogs() {
  const { logs = MOCK_LOGS, filterOptions = MOCK_FILTER_OPTIONS, stats = MOCK_STATS, query = {} } =
    usePage().props ?? {};

  const [search, setSearch] = useState(query.q ?? "");
  const searchTimer = useRef(null);

  function applyFilters(next) {
    router.get(
      "/system-logs",
      { ...query, ...next },
      { preserveState: true, preserveScroll: true, replace: true }
    );
  }

  function handleSearchChange(value) {
    setSearch(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => applyFilters({ q: value || undefined }), 400);
  }

  const hasActiveFilters = Boolean(
    query.q || query.event || query.subject_type || query.causer_id || (query.date_range && query.date_range !== "all")
  );

  function clearFilters() {
    setSearch("");
    router.get("/system-logs", {}, { preserveState: true, preserveScroll: true, replace: true });
  }

  return (
    <div className="syl-root">
      <Head title="System Logs"/>
      <div className="syl-header">
        <div>
          <div className="syl-eyebrow">ADMINISTRATION / SYSTEM LOGS</div>
          <h1 className="syl-title">System Logs</h1>
          <p className="syl-subtitle">Every create, update, status change, and removal across the system.</p>
        </div>
      </div>

      <div className="syl-stat-row">
        <StatCard icon={ScrollText} label="Total events" value={stats.total} />
        <StatCard icon={CalendarClock} label="Logged today" value={stats.today} />
        <StatCard icon={PlusCircle} label="Records created" value={stats.created} />
        <StatCard icon={Trash2} label="Records removed" value={stats.deleted} />
      </div>

      <div className="syl-panel">
        <div className="syl-toolbar">
          <div className="syl-search">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search logs, records, or people…"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>

          <Dropdown
            label="Event"
            value={query.event}
            options={filterOptions.events}
            onChange={(v) => applyFilters({ event: v ?? undefined })}
          />

          <Dropdown
            label="Record type"
            value={query.subject_type}
            options={filterOptions.subjectTypes}
            onChange={(v) => applyFilters({ subject_type: v ?? undefined })}
            icon={Boxes}
          />

          <Dropdown
            label="Person"
            value={query.causer_id}
            options={filterOptions.causers.map((c) => ({ value: c.id, label: c.name }))}
            onChange={(v) => applyFilters({ causer_id: v ?? undefined })}
            icon={UserCircle2}
          />

          <Dropdown
            label="All time"
            value={query.date_range}
            options={DATE_RANGES.filter((r) => r.key !== "all")}
            onChange={(v) => applyFilters({ date_range: v ?? undefined })}
            icon={CalendarClock}
          />

          {hasActiveFilters && (
            <button type="button" className="syl-clear-btn" onClick={clearFilters}>
              <X size={13} />
              Clear
            </button>
          )}
        </div>

        <div className="syl-list">
          {logs.data.length === 0 && (
            <div className="syl-empty">No activity matches these filters.</div>
          )}
          {logs.data.map((log) => (
            <LogRow key={log.id} log={log} />
          ))}
        </div>

        {logs.links && logs.links.length > 3 && (
          <div className="syl-pagination">
            {logs.links.map((link, idx) => (
              <button
                key={idx}
                type="button"
                disabled={!link.url}
                className={`syl-page-btn ${link.active ? "is-active" : ""}`}
                dangerouslySetInnerHTML={{ __html: link.label }}
                onClick={() =>
                  link.url &&
                  router.get(link.url, {}, { preserveState: true, preserveScroll: true, replace: true })
                }
              />
            ))}
          </div>
        )}
      </div>

      <style>{`
        .syl-root {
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
        .syl-root * { box-sizing: border-box; }

        .syl-header { margin-bottom: 20px; }
        .syl-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .syl-title { font-size: 22px; font-weight: 700; margin: 0; }
        .syl-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }

        .syl-stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
        .syl-stat { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; display: flex; align-items: center; gap: 12px; }
        .syl-stat-icon { width: 32px; height: 32px; border-radius: 8px; background: var(--surface-sunken); color: var(--amber); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .syl-stat-value { font-size: 19px; font-weight: 700; line-height: 1.2; }
        .syl-stat-label { font-size: 11px; color: var(--text-muted); margin-top: 1px; }

        .syl-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }

        .syl-toolbar { display: flex; align-items: center; gap: 8px; padding: 14px 16px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
        .syl-search { display: flex; align-items: center; gap: 8px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 0 12px; height: 36px; flex: 1; min-width: 200px; color: var(--text-muted); }
        .syl-search input { background: transparent; border: none; outline: none; color: var(--text); font-size: 12.5px; font-family: 'Inter', sans-serif; width: 100%; height: 100%; }
        .syl-search input::placeholder { color: var(--text-muted); }

        .syl-dropdown { position: relative; }
        .syl-dropdown-btn {
          display: inline-flex; align-items: center; gap: 6px; background: var(--surface-sunken); border: 1px solid var(--border);
          color: var(--text); font-weight: 600; font-size: 12px; padding: 0 12px; height: 36px; border-radius: 6px;
          cursor: pointer; font-family: 'Inter', sans-serif; white-space: nowrap;
        }
        .syl-dropdown-btn:hover { background: var(--surface-raised); }
        .syl-dropdown-menu {
          position: absolute; top: 42px; left: 0; background: var(--surface-raised); border: 1px solid var(--border);
          border-radius: 8px; padding: 6px; display: flex; flex-direction: column; gap: 2px; min-width: 170px; z-index: 20;
          box-shadow: 0 12px 30px rgba(0,0,0,0.4); max-height: 260px; overflow-y: auto;
        }
        .syl-dropdown-item {
          text-align: left; background: transparent; border: none; color: var(--text-muted); font-size: 12.5px;
          padding: 8px 10px; border-radius: 5px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .syl-dropdown-item:hover { background: var(--surface-sunken); color: var(--text); }
        .syl-dropdown-item.is-active { color: var(--amber); background: var(--surface-sunken); }

        .syl-clear-btn {
          display: inline-flex; align-items: center; gap: 6px; background: transparent; border: 1px solid var(--border);
          color: var(--text-muted); font-weight: 600; font-size: 12px; padding: 0 12px; height: 36px; border-radius: 6px;
          cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .syl-clear-btn:hover { color: var(--red); border-color: var(--red); }

        .syl-list { display: flex; flex-direction: column; }
        .syl-empty { padding: 40px 16px; text-align: center; color: var(--text-muted); font-size: 13px; }

        .syl-row { border-bottom: 1px solid var(--border); }
        .syl-row:last-child { border-bottom: none; }
        .syl-row-main { display: flex; align-items: flex-start; gap: 12px; padding: 14px 16px; }
        .syl-row-main.is-clickable { cursor: pointer; }
        .syl-row-main.is-clickable:hover { background: var(--surface-sunken); }

        .syl-row-icon { width: 28px; height: 28px; border-radius: 7px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: var(--surface-sunken); }
        .syl-row-icon.is-created { color: var(--green); }
        .syl-row-icon.is-updated { color: var(--sky); }
        .syl-row-icon.is-deleted { color: var(--red); }
        .syl-row-icon.is-status { color: var(--amber); }

        .syl-row-body { flex: 1; min-width: 0; }
        .syl-row-message { font-size: 13px; line-height: 1.4; }
        .syl-row-meta { display: flex; align-items: center; gap: 8px; margin-top: 6px; flex-wrap: wrap; }

        .syl-badge { font-size: 10.5px; font-weight: 700; letter-spacing: 0.02em; text-transform: uppercase; padding: 2px 7px; border-radius: 100px; }
        .syl-badge.is-created { color: var(--green); background: rgba(124, 184, 138, 0.12); }
        .syl-badge.is-updated { color: var(--sky); background: rgba(111, 168, 201, 0.12); }
        .syl-badge.is-deleted { color: var(--red); background: rgba(217, 105, 95, 0.12); }
        .syl-badge.is-status { color: var(--amber); background: rgba(226, 163, 54, 0.12); }

        .syl-row-subject { font-size: 11px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; }
        .syl-row-dot { color: var(--border); font-size: 10px; }
        .syl-row-causer { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; color: var(--text-muted); }

        .syl-row-time { font-size: 11px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; white-space: nowrap; padding-top: 2px; }
        .syl-row-chevron { color: var(--text-muted); padding-top: 4px; transition: transform 0.15s ease; }
        .syl-row.is-expanded .syl-row-chevron { transform: rotate(90deg); color: var(--amber); }

        .syl-row-changes { padding: 4px 16px 16px 56px; display: flex; flex-direction: column; gap: 6px; }
        .syl-change { display: flex; align-items: center; gap: 8px; font-size: 12px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 7px 10px; }
        .syl-change-label { color: var(--text-muted); min-width: 110px; font-weight: 600; }
        .syl-change-from { color: var(--red); text-decoration: line-through; opacity: 0.75; }
        .syl-change-arrow { color: var(--text-muted); flex-shrink: 0; }
        .syl-change-to { color: var(--green); font-weight: 600; }

        .syl-pagination { display: flex; align-items: center; justify-content: center; gap: 4px; padding: 14px 16px; border-top: 1px solid var(--border); flex-wrap: wrap; }
        .syl-page-btn {
          min-width: 30px; height: 30px; padding: 0 8px; border-radius: 6px; background: var(--surface-sunken); border: 1px solid var(--border);
          color: var(--text-muted); font-size: 12px; font-family: 'JetBrains Mono', monospace; cursor: pointer;
        }
        .syl-page-btn:hover:not(:disabled) { background: var(--surface-raised); color: var(--text); }
        .syl-page-btn.is-active { background: var(--amber-dim); color: var(--amber); border-color: var(--amber-dim); }
        .syl-page-btn:disabled { opacity: 0.35; cursor: default; }

        @media (max-width: 980px) {
          .syl-stat-row { grid-template-columns: repeat(2, 1fr); }
          .syl-row-time { display: none; }
        }
      `}</style>
    </div>
  );
}

SystemLogs.layout = (page) => <AdminLayout children={page} />;