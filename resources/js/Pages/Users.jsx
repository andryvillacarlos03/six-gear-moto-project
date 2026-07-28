import React, { useState, useMemo } from "react";
import {
  Users,
  UserCheck,
  UserPlus,
  UserX,
  Search,
  Plus,
  ChevronDown,
  SlidersHorizontal,
  X,
  ArrowUpDown,
  MoreVertical,
  Pencil,
  KeyRound,
  ShieldOff,
  ShieldCheck,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---- Sample data — presentational only ----------------------------------
const KPIS = [
  { id: "total", label: "Total Users", value: 24, delta: "+3 this month", trend: "up", icon: Users },
  { id: "active", label: "Active Now", value: 18, delta: "75% of roster", trend: "up", icon: UserCheck },
  { id: "new", label: "New This Month", value: 5, delta: "Onboarded in July", trend: "up", icon: UserPlus },
  { id: "suspended", label: "Suspended", value: 2, delta: "Access revoked", trend: "down", icon: UserX },
];

const ROLES = ["Admin", "Store Manager", "Cashier", "Inventory Clerk", "Auditor"];
const SORTS = ["Name (A–Z)", "Recently Active", "Date Added (Newest)"];

// Rough recency ranking for the "Recently Active" sort (lower = more recent)
const LAST_ACTIVE_RANK = {
  "Just now": 0,
  "3 min ago": 1,
  "12 min ago": 2,
  "40 min ago": 3,
  "1 hr ago": 4,
  "14 days ago": 5,
  "Never signed in": 6,
};

const USERS = [
  { id: "u1", name: "Jenna Bautista", email: "jenna.bautista@motoparts.ph", role: "Cashier", status: "active", lastActive: "3 min ago", added: "Jan 12, 2025", initials: "JB" },
  { id: "u2", name: "Miko Alvarez", email: "mico.alvarez@motoparts.ph", role: "Inventory Clerk", status: "active", lastActive: "12 min ago", added: "Feb 03, 2025", initials: "MA" },
  { id: "u3", name: "Rhea Dizon", email: "rhea.dizon@motoparts.ph", role: "Store Manager", status: "active", lastActive: "1 hr ago", added: "Nov 18, 2024", initials: "RD" },
  { id: "u4", name: "Carlo Ventura", email: "carlo.ventura@motoparts.ph", role: "Admin", status: "active", lastActive: "Just now", added: "Aug 02, 2024", initials: "CV" },
  { id: "u5", name: "Pia Santos", email: "pia.santos@motoparts.ph", role: "Auditor", status: "pending", lastActive: "Never signed in", added: "Jul 21, 2026", initials: "PS" },
  { id: "u6", name: "Tonyo Reyes", email: "tonyo.reyes@motoparts.ph", role: "Cashier", status: "suspended", lastActive: "14 days ago", added: "May 09, 2025", initials: "TR" },
  { id: "u7", name: "Lita Fernandez", email: "lita.fernandez@motoparts.ph", role: "Inventory Clerk", status: "active", lastActive: "40 min ago", added: "Mar 27, 2025", initials: "LF" },
  { id: "u8", name: "Dindo Cruz", email: "dindo.cruz@motoparts.ph", role: "Cashier", status: "pending", lastActive: "Never signed in", added: "Jul 24, 2026", initials: "DC" },
];

const STATUS_META = {
  active: { label: "Active", color: "var(--green)" },
  pending: { label: "Pending", color: "var(--amber)" },
  suspended: { label: "Suspended", color: "var(--rust)" },
};

const TABS = [
  { id: "all", label: "All", count: USERS.length },
  { id: "active", label: "Active", count: USERS.filter((u) => u.status === "active").length },
  { id: "pending", label: "Pending", count: USERS.filter((u) => u.status === "pending").length },
  { id: "suspended", label: "Suspended", count: USERS.filter((u) => u.status === "suspended").length },
];

export default function UsersList() {
  const [activeTab, setActiveTab] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(() => new Set());
  const [openMenu, setOpenMenu] = useState(null); // 'role' | 'sort' | rowId | null
  const [checkedRoles, setCheckedRoles] = useState(() => new Set());
  const [sortBy, setSortBy] = useState(SORTS[1]);
  const [sortDir, setSortDir] = useState("desc");

  const toggleRole = (role) =>
    setCheckedRoles((prev) => {
      const next = new Set(prev);
      next.has(role) ? next.delete(role) : next.add(role);
      return next;
    });

  const defaultDirFor = (label) => (label === "Name (A–Z)" ? "asc" : "desc");
  const applySort = (label) => { setSortBy(label); setSortDir(defaultDirFor(label)); };
  const toggleSort = (label) => {
    if (sortBy === label) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      applySort(label);
    }
  };

  // ---- Actual filtering + sorting of the table rows ----------------------
  const filteredUsers = useMemo(() => {
    let rows = USERS.slice();

    if (activeTab !== "all") {
      rows = rows.filter((u) => u.status === activeTab);
    }

    const q = query.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    }

    if (checkedRoles.size > 0) {
      rows = rows.filter((u) => checkedRoles.has(u.role));
    }

    rows.sort((a, b) => {
      if (sortBy === "Name (A–Z)") {
        const cmp = a.name.localeCompare(b.name);
        return sortDir === "asc" ? cmp : -cmp;
      }
      if (sortBy === "Recently Active") {
        const rankA = LAST_ACTIVE_RANK[a.lastActive] ?? 99;
        const rankB = LAST_ACTIVE_RANK[b.lastActive] ?? 99;
        const cmp = rankA - rankB; // ascending rank = most recent first
        return sortDir === "desc" ? cmp : -cmp;
      }
      if (sortBy === "Date Added (Newest)") {
        const cmp = new Date(b.added) - new Date(a.added); // newest first
        return sortDir === "desc" ? cmp : -cmp;
      }
      return 0;
    });

    return rows;
  }, [activeTab, query, checkedRoles, sortBy, sortDir]);

  const allChecked = filteredUsers.length > 0 && filteredUsers.every((u) => selected.has(u.id));
  const someChecked = filteredUsers.some((u) => selected.has(u.id)) && !allChecked;

  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allChecked) {
        filteredUsers.forEach((u) => next.delete(u.id));
      } else {
        filteredUsers.forEach((u) => next.add(u.id));
      }
      return next;
    });

  const toggleRow = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const activeFilterChips = Array.from(checkedRoles).map((r) => ({
    key: `role:${r}`,
    label: r,
    onRemove: () => toggleRole(r),
  }));

  const clearAllFilters = () => {
    setCheckedRoles(new Set());
    setQuery("");
    setActiveTab("all");
  };

  return (
    <div className="ul-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

        .ul-root {
          --bg: #17191b;
          --surface: #1e2224;
          --surface-raised: #262b2e;
          --border: #33383b;
          --text: #eae7e0;
          --text-muted: #8f979b;
          --amber: #e2a336;
          --amber-dim: #6b552a;
          --rust: #c4552c;
          --green: #6a9a5b;
          font-family: 'Inter', sans-serif;
          color: var(--text);
        }

        button { font-family: inherit; }
        *:focus-visible { outline: 2px solid var(--amber); outline-offset: 1px; }

        /* ---------- Header ---------- */
        .ul-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }
        .ul-eyebrow {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          color: var(--amber);
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .ul-title {
          font-family: 'Oswald', sans-serif;
          font-size: 22px;
          font-weight: 600;
          margin-top: 4px;
        }
        .ul-subtitle { color: var(--text-muted); font-size: 13px; margin-top: 6px; max-width: 480px; line-height: 1.5; }

        .ul-btn-primary {
          display: flex;
          align-items: center;
          gap: 7px;
          background: var(--amber);
          color: #17191b;
          border: none;
          border-radius: 7px;
          padding: 10px 16px;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          flex-shrink: 0;
        }
        .ul-btn-primary:hover { background: #eeb454; }

        /* ---------- KPI cards ---------- */
        .ul-kpis {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin-bottom: 20px;
        }
        .ul-kpi-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .ul-kpi-top { display: flex; align-items: center; justify-content: space-between; }
        .ul-kpi-icon {
          width: 32px;
          height: 32px;
          border-radius: 7px;
          background: var(--surface-raised);
          border: 1px solid var(--amber-dim);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--amber);
          flex-shrink: 0;
        }
        .ul-kpi-value {
          font-family: 'JetBrains Mono', monospace;
          font-size: 26px;
          font-weight: 700;
          line-height: 1;
        }
        .ul-kpi-label { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
        .ul-kpi-delta {
          font-size: 11px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .ul-kpi-delta.up { color: var(--green); }
        .ul-kpi-delta.down { color: var(--rust); }
        .ul-kpi-delta.flat { color: var(--text-muted); }

        /* ---------- Filter bar ---------- */
        .ul-filters {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 14px;
          margin-bottom: 16px;
        }
        .ul-filters-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

        .ul-search {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 7px;
          padding: 0 10px;
          height: 36px;
          flex: 1 1 220px;
          min-width: 180px;
        }
        .ul-search:focus-within { border-color: var(--amber-dim); }
        .ul-search svg { color: var(--text-muted); flex-shrink: 0; }
        .ul-search input {
          background: transparent;
          border: none;
          outline: none;
          color: var(--text);
          font-size: 12.5px;
          width: 100%;
        }
        .ul-search input::placeholder { color: var(--text-muted); }

        .ul-dropdown-wrap { position: relative; flex-shrink: 0; }
        .ul-dropdown-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          height: 36px;
          padding: 0 12px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 7px;
          color: var(--text);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          white-space: nowrap;
        }
        .ul-dropdown-btn:hover { border-color: var(--amber-dim); }
        .ul-dropdown-btn .ul-count {
          background: var(--amber);
          color: #17191b;
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          font-weight: 700;
          border-radius: 8px;
          min-width: 16px;
          height: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0 4px;
        }

        .ul-panel {
          position: absolute;
          top: calc(100% + 6px);
          left: 0;
          min-width: 210px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
          box-shadow: 0 10px 28px rgba(0,0,0,0.45);
          padding: 6px;
          z-index: 30;
        }
        .ul-panel-check {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 7px 8px;
          background: transparent;
          border: none;
          border-radius: 5px;
          color: var(--text);
          font-size: 12.5px;
          cursor: pointer;
          text-align: left;
        }
        .ul-panel-check:hover { background: var(--surface); }
        .ul-checkbox {
          width: 15px;
          height: 15px;
          border-radius: 4px;
          border: 1px solid var(--border);
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--surface);
        }
        .ul-checkbox.checked { background: var(--amber); border-color: var(--amber); color: #17191b; }
        .ul-checkbox.dash { background: var(--amber-dim); border-color: var(--amber-dim); }
        .ul-radio {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1px solid var(--border);
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .ul-radio.checked { border-color: var(--amber); }
        .ul-radio.checked::after {
          content: "";
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--amber);
        }

        .ul-clear-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          height: 36px;
          padding: 0 10px;
          background: transparent;
          border: 1px dashed var(--border);
          border-radius: 7px;
          color: var(--text-muted);
          font-size: 12px;
          cursor: pointer;
          margin-left: auto;
        }
        .ul-clear-btn:hover { color: var(--text); border-color: var(--rust); }

        .ul-chips { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
        .ul-chip {
          display: flex;
          align-items: center;
          gap: 6px;
          background: rgba(226, 163, 54, 0.1);
          border: 1px solid var(--amber-dim);
          color: var(--amber);
          border-radius: 20px;
          padding: 4px 6px 4px 10px;
          font-size: 11.5px;
          font-weight: 500;
        }
        .ul-chip button { display: flex; background: transparent; border: none; color: var(--amber); cursor: pointer; padding: 2px; }

        /* ---------- Tabs ---------- */
        .ul-tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--border); margin-bottom: 16px; }
        .ul-tab {
          display: flex;
          align-items: center;
          gap: 7px;
          background: transparent;
          border: none;
          padding: 10px 4px;
          margin-right: 18px;
          color: var(--text-muted);
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          position: relative;
        }
        .ul-tab.active { color: var(--text); }
        .ul-tab.active::after {
          content: "";
          position: absolute;
          left: 0; right: 0; bottom: -1px;
          height: 2px;
          background: var(--amber);
        }
        .ul-tab-count {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          font-weight: 700;
          color: var(--text-muted);
          background: var(--surface-raised);
          border-radius: 8px;
          padding: 1px 6px;
        }
        .ul-tab.active .ul-tab-count { color: var(--amber); }

        /* ---------- Bulk bar ---------- */
        .ul-bulk-bar {
          display: flex;
          align-items: center;
          gap: 12px;
          background: rgba(226, 163, 54, 0.08);
          border: 1px solid var(--amber-dim);
          border-radius: 8px;
          padding: 10px 14px;
          margin-bottom: 12px;
          font-size: 12.5px;
        }
        .ul-bulk-bar strong { color: var(--amber); }
        .ul-bulk-actions { display: flex; gap: 8px; margin-left: auto; }
        .ul-bulk-actions button {
          display: flex;
          align-items: center;
          gap: 6px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          color: var(--text);
          border-radius: 6px;
          padding: 6px 10px;
          font-size: 12px;
          cursor: pointer;
        }
        .ul-bulk-actions button:hover { border-color: var(--amber-dim); }
        .ul-bulk-actions button.danger:hover { border-color: var(--rust); color: var(--rust); }

        /* ---------- Table ---------- */
        .ul-table-wrap {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          overflow: hidden;
        }
        table.ul-table { width: 100%; border-collapse: collapse; }
        .ul-table thead th {
          text-align: left;
          font-family: 'Oswald', sans-serif;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--text-muted);
          padding: 12px 14px;
          border-bottom: 1px solid var(--border);
          background: var(--surface-raised);
          white-space: nowrap;
        }
        .ul-th-sort {
          display: flex;
          align-items: center;
          gap: 5px;
          background: transparent;
          border: none;
          color: inherit;
          font: inherit;
          text-transform: inherit;
          letter-spacing: inherit;
          cursor: pointer;
          padding: 0;
        }
        .ul-th-sort:hover { color: var(--text); }
        .ul-th-sort svg { opacity: 0.6; }
        .ul-th-sort.active svg { opacity: 1; color: var(--amber); }

        .ul-table tbody td { padding: 11px 14px; border-bottom: 1px solid var(--border); font-size: 12.5px; vertical-align: middle; }
        .ul-table tbody tr:last-child td { border-bottom: none; }
        .ul-table tbody tr:hover { background: rgba(255,255,255,0.02); }
        .ul-table tbody tr.selected { background: rgba(226, 163, 54, 0.06); }

        .ul-user-cell { display: flex; align-items: center; gap: 10px; }
        .ul-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          font-weight: 700;
          color: var(--amber);
          flex-shrink: 0;
        }
        .ul-user-name { font-weight: 600; color: var(--text); }
        .ul-user-email { font-size: 11.5px; color: var(--text-muted); margin-top: 1px; }

        .ul-role-badge {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          font-weight: 700;
          color: var(--text);
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 3px 7px;
          white-space: nowrap;
        }

        .ul-status { display: flex; align-items: center; gap: 6px; font-weight: 600; white-space: nowrap; }
        .ul-status-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }

        .ul-muted { color: var(--text-muted); }

        .ul-row-menu-wrap { position: relative; }
        .ul-icon-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          background: transparent;
          border: 1px solid transparent;
          border-radius: 6px;
          color: var(--text-muted);
          cursor: pointer;
        }
        .ul-icon-btn:hover { color: var(--text); background: var(--surface-raised); border-color: var(--border); }
        .ul-row-menu {
          position: absolute;
          top: calc(100% + 4px);
          right: 0;
          min-width: 180px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
          box-shadow: 0 10px 28px rgba(0,0,0,0.45);
          padding: 6px;
          z-index: 30;
        }
        .ul-row-menu button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 7px 8px;
          background: transparent;
          border: none;
          border-radius: 5px;
          color: var(--text);
          font-size: 12.5px;
          cursor: pointer;
          text-align: left;
        }
        .ul-row-menu button:hover { background: var(--surface); }
        .ul-row-menu button.danger { color: var(--rust); }

        /* ---------- Pagination ---------- */
        .ul-pagination {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 14px;
          border-top: 1px solid var(--border);
          font-size: 12px;
          color: var(--text-muted);
          flex-wrap: wrap;
          gap: 10px;
        }
        .ul-page-btns { display: flex; align-items: center; gap: 4px; }
        .ul-page-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 28px;
          height: 28px;
          padding: 0 6px;
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text-muted);
          font-size: 12px;
          cursor: pointer;
        }
        .ul-page-btn:hover { color: var(--text); border-color: var(--amber-dim); }
        .ul-page-btn.active { background: var(--amber); border-color: var(--amber); color: #17191b; font-weight: 700; }
        .ul-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        @media (max-width: 1000px) {
          .ul-kpis { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 720px) {
          .ul-kpis { grid-template-columns: 1fr; }
          .ul-table thead { display: none; }
          .ul-table, .ul-table tbody, .ul-table tbody tr, .ul-table tbody td { display: block; width: 100%; }
          .ul-table tbody tr { padding: 12px 14px; border-bottom: 1px solid var(--border); }
          .ul-table tbody td { border-bottom: none; padding: 3px 0; }
          .ul-user-cell { margin-bottom: 6px; }
        }
      `}</style>

      {/* Header */}
      <div className="ul-header">
        <div>
          <div className="ul-eyebrow">M-01 · User &amp; Access</div>
          <div className="ul-title">User Account Administration</div>
          <div className="ul-subtitle">
            Manage staff accounts, roles, and access across every branch terminal.
          </div>
        </div>
        <button className="ul-btn-primary">
          <Plus size={16} />
          Add User
        </button>
      </div>

      {/* KPI cards */}
      <div className="ul-kpis">
        {KPIS.map((k) => {
          const Icon = k.icon;
          const TrendIcon = k.trend === "up" ? ArrowUp : k.trend === "down" ? ArrowDown : null;
          return (
            <div className="ul-kpi-card" key={k.id}>
              <div className="ul-kpi-top">
                <div className="ul-kpi-icon"><Icon size={16} /></div>
              </div>
              <div>
                <div className="ul-kpi-value">{k.value}</div>
                <div className="ul-kpi-label">{k.label}</div>
              </div>
              <div className={`ul-kpi-delta ${k.trend}`}>
                {TrendIcon && <TrendIcon size={11} />}
                {k.delta}
              </div>
            </div>
          );
        })}
      </div>

      {/* Status tabs */}
      <div className="ul-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`ul-tab ${activeTab === t.id ? "active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
            <span className="ul-tab-count">{t.count}</span>
          </button>
        ))}
      </div>

      {/* Filter bar — now actually filters the table below */}
      <div className="ul-filters">
        <div className="ul-filters-row">
          <div className="ul-search">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search users"
            />
          </div>

          {/* Role filter */}
          <div className="ul-dropdown-wrap">
            <button
              className="ul-dropdown-btn"
              onClick={() => setOpenMenu(openMenu === "role" ? null : "role")}
            >
              Role
              {checkedRoles.size > 0 && <span className="ul-count">{checkedRoles.size}</span>}
              <ChevronDown size={13} />
            </button>
            {openMenu === "role" && (
              <div className="ul-panel">
                {ROLES.map((r) => (
                  <button key={r} className="ul-panel-check" onClick={() => toggleRole(r)}>
                    <span className={`ul-checkbox ${checkedRoles.has(r) ? "checked" : ""}`}>
                      {checkedRoles.has(r) && "✓"}
                    </span>
                    {r}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sort */}
          <div className="ul-dropdown-wrap">
            <button
              className="ul-dropdown-btn"
              onClick={() => setOpenMenu(openMenu === "sort" ? null : "sort")}
            >
              <SlidersHorizontal size={13} />
              Sort: {sortBy}
              <ChevronDown size={13} />
            </button>
            {openMenu === "sort" && (
              <div className="ul-panel">
                {SORTS.map((s) => (
                  <button
                    key={s}
                    className="ul-panel-check"
                    onClick={() => { applySort(s); setOpenMenu(null); }}
                  >
                    <span className={`ul-radio ${sortBy === s ? "checked" : ""}`} />
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {(activeFilterChips.length > 0 || query) && (
            <button className="ul-clear-btn" onClick={clearAllFilters}>
              <X size={13} />
              Clear filters
            </button>
          )}
        </div>

        {activeFilterChips.length > 0 && (
          <div className="ul-chips">
            {activeFilterChips.map((c) => (
              <span className="ul-chip" key={c.key}>
                {c.label}
                <button onClick={c.onRemove} aria-label={`Remove ${c.label} filter`}>
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="ul-bulk-bar">
          <span><strong>{selected.size}</strong> user{selected.size > 1 ? "s" : ""} selected</span>
          <div className="ul-bulk-actions">
            <button><ShieldCheck size={13} /> Activate</button>
            <button><ShieldOff size={13} /> Suspend</button>
            <button className="danger"><Trash2 size={13} /> Remove</button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="ul-table-wrap">
        <table className="ul-table">
          <thead>
            <tr>
              <th style={{ width: 36 }}>
                <span
                  className={`ul-checkbox ${allChecked ? "checked" : someChecked ? "dash" : ""}`}
                  role="checkbox"
                  aria-checked={allChecked}
                  tabIndex={0}
                  onClick={toggleAll}
                  onKeyDown={(e) => e.key === "Enter" && toggleAll()}
                >
                  {allChecked && "✓"}
                  {someChecked && "–"}
                </span>
              </th>
              <th>
                <button
                  className={`ul-th-sort ${sortBy === "Name (A–Z)" ? "active" : ""}`}
                  onClick={() => toggleSort("Name (A–Z)")}
                >
                  User <ArrowUpDown size={12} />
                </button>
              </th>
              <th>Role</th>
              <th>Status</th>
              <th>
                <button
                  className={`ul-th-sort ${sortBy === "Recently Active" ? "active" : ""}`}
                  onClick={() => toggleSort("Recently Active")}
                >
                  Last Active <ArrowUpDown size={12} />
                </button>
              </th>
              <th>
                <button
                  className={`ul-th-sort ${sortBy === "Date Added (Newest)" ? "active" : ""}`}
                  onClick={() => toggleSort("Date Added (Newest)")}
                >
                  Date Added <ArrowUpDown size={12} />
                </button>
              </th>
              <th style={{ width: 44 }} />
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", padding: "28px 14px", color: "var(--text-muted)" }}>
                  No users match your filters.
                </td>
              </tr>
            )}
            {filteredUsers.map((u) => {
              const isChecked = selected.has(u.id);
              const meta = STATUS_META[u.status];
              return (
                <tr key={u.id} className={isChecked ? "selected" : ""}>
                  <td>
                    <span
                      className={`ul-checkbox ${isChecked ? "checked" : ""}`}
                      role="checkbox"
                      aria-checked={isChecked}
                      tabIndex={0}
                      onClick={() => toggleRow(u.id)}
                      onKeyDown={(e) => e.key === "Enter" && toggleRow(u.id)}
                    >
                      {isChecked && "✓"}
                    </span>
                  </td>
                  <td>
                    <div className="ul-user-cell">
                      <div className="ul-avatar">{u.initials}</div>
                      <div>
                        <div className="ul-user-name">{u.name}</div>
                        <div className="ul-user-email">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="ul-role-badge">{u.role}</span></td>
                  <td>
                    <span className="ul-status" style={{ color: meta.color }}>
                      <span className="ul-status-dot" style={{ background: meta.color }} />
                      {meta.label}
                    </span>
                  </td>
                  <td className="ul-muted">{u.lastActive}</td>
                  <td className="ul-muted">{u.added}</td>
                  <td>
                    <div className="ul-row-menu-wrap">
                      <button
                        className="ul-icon-btn"
                        aria-label={`Actions for ${u.name}`}
                        onClick={() => setOpenMenu(openMenu === u.id ? null : u.id)}
                      >
                        <MoreVertical size={15} />
                      </button>
                      {openMenu === u.id && (
                        <div className="ul-row-menu" role="menu">
                          <button><Pencil size={13} /> Edit details</button>
                          <button><KeyRound size={13} /> Reset password</button>
                          {u.status === "suspended" ? (
                            <button><ShieldCheck size={13} /> Reactivate</button>
                          ) : (
                            <button><ShieldOff size={13} /> Suspend access</button>
                          )}
                          <button className="danger"><Trash2 size={13} /> Remove user</button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="ul-pagination">
          <span>Showing {filteredUsers.length} of {USERS.length} users</span>
          <div className="ul-page-btns">
            <button className="ul-page-btn" disabled><ChevronLeft size={14} /></button>
            <button className="ul-page-btn active">1</button>
            <button className="ul-page-btn" disabled><ChevronRight size={14} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

UsersList.layout = (page) => <AdminLayout children={page}/>