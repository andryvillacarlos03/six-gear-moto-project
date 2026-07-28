import React, { useState } from "react";
import {
  Menu,
  Search,
  BellRing,
  ChevronRight,
  ChevronDown,
  CircleUserRound,
  X,
} from "lucide-react";

export default function Topbar({
  onToggleNav = () => {},
  breadcrumb = { moduleLabel: "", itemLabel: "" },
  alertCount = 0,
  alertSummary = "Reorder & Low Stock Alerts",
  shiftOpen = true,
  userName = "J. Bautista",
  userRole = "Cashier",
  searchValue = "",
  onSearchChange = () => {},
}) {
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <header className="tb-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

        .tb-root {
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
          position: relative;
        }
        .tb-bar {
          height: 60px;
          background: var(--bg);
          border-bottom: 1px solid var(--border);
          border-bottom: 2px solid ${shiftOpen ? "rgba(106,154,91,0.35)" : "var(--border)"};
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 0 16px;
          box-sizing: border-box;
        }
        .tb-icon-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text-muted);
          cursor: pointer;
          flex-shrink: 0;
        }
        .tb-icon-btn:hover { color: var(--text); border-color: var(--amber-dim); }
        .tb-icon-btn:focus-visible,
        .tb-search input:focus-visible,
        .tb-profile:focus-visible,
        .tb-menu-item:focus-visible {
          outline: 2px solid var(--amber);
          outline-offset: 1px;
        }

        .tb-breadcrumb { display: flex; align-items: center; gap: 6px; min-width: 0; }
        .tb-crumb-module {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          color: var(--amber);
          letter-spacing: 0.03em;
          white-space: nowrap;
          text-transform: uppercase;
        }
        .tb-crumb-sep { color: var(--text-muted); flex-shrink: 0; }
        .tb-crumb-item {
          font-family: 'Oswald', sans-serif;
          font-size: 15px;
          font-weight: 600;
          letter-spacing: 0.01em;
          color: var(--text);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .tb-search {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 7px;
          padding: 0 10px;
          height: 34px;
          width: 280px;
          margin-left: auto;
          flex-shrink: 1;
          min-width: 120px;
        }
        .tb-search:focus-within { border-color: var(--amber-dim); }
        .tb-search input {
          background: transparent;
          border: none;
          outline: none;
          color: var(--text);
          font-family: 'Inter', sans-serif;
          font-size: 12.5px;
          width: 100%;
        }
        .tb-search input::placeholder { color: var(--text-muted); }
        .tb-search svg { flex-shrink: 0; color: var(--text-muted); }
        .tb-search-clear {
          display: flex;
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 2px;
          flex-shrink: 0;
        }
        .tb-search-clear:hover { color: var(--text); }
        .tb-search-kbd {
          font-family: 'JetBrains Mono', monospace;
          font-size: 9.5px;
          color: var(--text-muted);
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 1px 5px;
          flex-shrink: 0;
        }

        .tb-shift {
          display: flex;
          align-items: center;
          gap: 6px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.03em;
          padding: 5px 9px;
          border-radius: 5px;
          border: 1px solid var(--border);
          color: var(--text-muted);
          flex-shrink: 0;
          white-space: nowrap;
        }
        .tb-shift-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }

        .tb-actions {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-left: auto;
          flex-shrink: 0;
        }

        .tb-popover-wrap { position: relative; flex-shrink: 0; }
        .tb-bell-badge {
          position: absolute;
          top: -4px;
          right: -4px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 9px;
          font-weight: 700;
          color: #17191b;
          background: var(--rust);
          border-radius: 8px;
          min-width: 15px;
          height: 15px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0 3px;
          pointer-events: none;
        }

        .tb-popover {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 220px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.4);
          padding: 6px;
          z-index: 50;
        }
        .tb-popover-title {
          font-family: 'Oswald', sans-serif;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--text-muted);
          padding: 6px 8px;
        }
        .tb-menu-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 8px;
          text-align: left;
          padding: 8px;
          background: transparent;
          border: none;
          border-radius: 5px;
          color: var(--text);
          font-size: 12.5px;
          cursor: pointer;
        }
        .tb-menu-item:hover { background: var(--surface); }

        .tb-profile {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 4px 8px 4px 4px;
          border-radius: 20px;
          border: 1px solid var(--border);
          background: var(--surface);
          cursor: pointer;
          flex-shrink: 0;
        }
        .tb-profile:hover { border-color: var(--amber-dim); }
        .tb-avatar {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: var(--surface-raised);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--amber);
          flex-shrink: 0;
        }
        .tb-profile-text { line-height: 1.15; white-space: nowrap; }
        .tb-profile-name { font-size: 11.5px; font-weight: 600; color: var(--text); }
        .tb-profile-role {
          font-family: 'JetBrains Mono', monospace;
          font-size: 9px;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }

        .tb-mobile-search-btn { display: none; }
        .tb-mobile-search-row { display: none; }

        @media (max-width: 720px) {
          .tb-search { display: none; }
          .tb-search-kbd { display: none; }
          .tb-mobile-search-btn { display: flex; }
          .tb-shift span { display: none; }
          .tb-profile-text { display: none; }
          .tb-mobile-search-row {
            display: ${mobileSearchOpen ? "flex" : "none"};
            align-items: center;
            gap: 8px;
            padding: 0 16px 10px;
            background: var(--bg);
            border-bottom: 1px solid var(--border);
          }
          .tb-mobile-search-row .tb-search { width: 100%; margin-left: 0; }
        }
      `}</style>

      <div className="tb-bar">
        <button className="tb-icon-btn" onClick={onToggleNav} aria-label="Toggle navigation">
          <Menu size={16} />
        </button>

        <div className="tb-breadcrumb">
          <span className="tb-crumb-module">{breadcrumb.moduleLabel}</span>
          <ChevronRight size={13} className="tb-crumb-sep" />
          <span className="tb-crumb-item">{breadcrumb.itemLabel}</span>
        </div>

        <div className="tb-actions">
          <div className="tb-popover-wrap">
            <button
              className="tb-icon-btn"
              title="Alerts"
              aria-label={`Alerts, ${alertCount} unread`}
              aria-expanded={alertsOpen}
              onClick={() => setAlertsOpen((o) => !o)}
              onBlur={(e) => { if (!e.currentTarget.parentElement.contains(e.relatedTarget)) setAlertsOpen(false); }}
            >
              <BellRing size={16} />
            </button>
            {alertCount > 0 && <span className="tb-bell-badge">{alertCount}</span>}
            {alertsOpen && (
              <div className="tb-popover" role="menu">
                <div className="tb-popover-title">Alerts</div>
                <div className="tb-menu-item" style={{ cursor: "default" }}>
                  {alertCount > 0
                    ? `${alertCount} item${alertCount === 1 ? "" : "s"} in ${alertSummary}`
                    : "You're all caught up."}
                </div>
              </div>
            )}
          </div>

          <div className="tb-popover-wrap">
            <button
              className="tb-profile"
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen((o) => !o)}
              onBlur={(e) => { if (!e.currentTarget.parentElement.contains(e.relatedTarget)) setProfileOpen(false); }}
            >
              <div className="tb-avatar">
                <CircleUserRound size={16} />
              </div>
              <div className="tb-profile-text">
                <div className="tb-profile-name">{userName}</div>
                <div className="tb-profile-role">{userRole}</div>
              </div>
              <ChevronDown size={13} color="var(--text-muted)" />
            </button>
            {profileOpen && (
              <div className="tb-popover" role="menu">
                <div className="tb-popover-title">{userName} · {userRole}</div>
                <button className="tb-menu-item">Switch user</button>
                <button className="tb-menu-item">Sign out</button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="tb-mobile-search-row">
        <div className="tb-search">
          <Search size={14} />
          <input
            type="text"
            placeholder="Search part no. or model..."
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search part number or model"
            autoFocus
          />
        </div>
      </div>
    </header>
  );
}