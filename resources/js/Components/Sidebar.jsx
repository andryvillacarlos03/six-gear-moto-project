import React, { useEffect, useState } from "react";
import { Link, usePage } from "@inertiajs/react";
import {
  ShieldCheck,
  UserCog,
  KeyRound,
  ScrollText,
  Boxes,
  GitBranch,
  Tags,
  ClipboardEdit,
  Barcode,
  Truck,
  BookUser,
  FileText,
  PackageCheck,
  Undo2,
  ScanBarcode,
  ShoppingCart,
  Repeat,
  Receipt,
  Gauge,
  BellRing,
  TrendingUp,
  Table,
  Settings2,
  Percent,
  DatabaseBackup,
  Wrench,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  SearchX,
  X,
} from "lucide-react";

// ---- helpers -------------------------------------------------------------

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// ---- Data model: mirrors the 6 backend modules, in their real order ----
// Each item gets a `href` derived from its module + item label, which is
// what the Inertia <Link> below navigates to and what drives active state.
const RAW_MODULES = [
  {
    label: "User & Access",
    icon: ShieldCheck,
    items: [
      { label: "Role & Permission Control", icon: KeyRound },
      { label: "User Account Administration", icon: UserCog },
      { label: "Audit Trail Logs", icon: ScrollText },
    ],
  },
  {
    label: "Inventory & Catalog",
    icon: Boxes,
    items: [
      { label: "Parts Masterfile", icon: Boxes },
      { label: "Compatibility Matrix", icon: GitBranch },
      { label: "Category & Brand Setup", icon: Tags },
      { label: "Stock Adjustment Ledger", icon: ClipboardEdit },
      { label: "Barcode Generation", icon: Barcode },
    ],
  },
  {
    label: "Procurement & Suppliers",
    icon: Truck,
    items: [
      { label: "Supplier Directory", icon: BookUser },
      { label: "Purchase Order Creation", icon: FileText },
      { label: "Goods Receipt (Grx)", icon: PackageCheck },
      { label: "Return to Vendor (RTV)", icon: Undo2 },
    ],
  },
  {
    label: "Point of Sale",
    icon: ScanBarcode,
    items: [
      { label: "Cashiering Interface", icon: ScanBarcode },
      { label: "Cart & Transaction", icon: ShoppingCart },
      { label: "Returns & Exchanges", icon: Repeat },
      { label: "Receipt Generation", icon: Receipt },
    ],
  },
  {
    label: "Analytics & Reporting",
    icon: Gauge,
    items: [
      { label: "Executive Dashboard", icon: Gauge },
      { label: "Reorder & Low Stock Alerts", icon: BellRing, badge: 6 },
      { label: "Movement Analysis", icon: TrendingUp },
      { label: "Sales Ledgers", icon: Table },
    ],
  },
  {
    label: "System Configuration",
    icon: Settings2,
    items: [
      { label: "Store Profile", icon: Settings2 },
      { label: "Discount & Tax Rules", icon: Percent },
      { label: "Data Maintenance", icon: DatabaseBackup },
    ],
  },
];

export const MODULES = RAW_MODULES.map((mod) => ({
  ...mod,
  items: mod.items.map((item) => ({
    ...item,
    href: `/${slugify(mod.label)}/${slugify(item.label)}`,
  })),
}));

function moduleOfHref(url) {
  return MODULES.find((m) => m.items.some((i) => url === i.href || url?.startsWith(i.href + "/")))
    ?.label;
}

export default function PartsShopSidebar({
  collapsed = false,
  onToggleCollapsed = () => {},
  mobileOpen = false,
  onCloseMobile = () => {},
  query = "",
}) {
  const { url } = usePage();

  const isItemActive = (item) => url === item.href || url?.startsWith(item.href + "?");

  const [openModules, setOpenModules] = useState(
    () => new Set([moduleOfHref(url), "Point of Sale"].filter(Boolean))
  );
  const [hoveredMod, setHoveredMod] = useState(null);

  // The desktop "collapsed" rail state should never leak into the mobile
  // drawer — the drawer is always shown fully expanded regardless of
  // whatever collapsed/expanded state the desktop rail was last left in.
  const effectiveCollapsed = mobileOpen ? false : collapsed;

  // Keep the module containing the active item expanded when the current
  // Inertia page changes, without collapsing others.
  useEffect(() => {
    const modLabel = moduleOfHref(url);
    if (modLabel) setOpenModules((prev) => new Set(prev).add(modLabel));
  }, [url]);

  // Lock background scroll while the mobile drawer is open.
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const q = query.trim().toLowerCase();
  const isSearching = q.length > 0;

  const visibleModules = isSearching
    ? MODULES.map((mod) => {
        const modMatches = mod.label.toLowerCase().includes(q);
        const items = modMatches
          ? mod.items
          : mod.items.filter((i) => i.label.toLowerCase().includes(q));
        return { ...mod, items };
      }).filter((mod) => mod.items.length > 0)
    : MODULES;

  const toggleModule = (label) => {
    setOpenModules((prev) => {
      const next = new Set(prev);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });
  };

  return (
    <div className="psb-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

        .psb-root {
          --bg: #17191b;
          --surface: #1e2224;
          --surface-raised: #262b2e;
          --border: #33383b;
          --text: #eae7e0;
          --text-muted: #8f979b;
          --amber: #e2a336;
          --amber-dim: #6b552a;
          --rust: #c4552c;
          font-family: 'Inter', sans-serif;
        }

        .psb-backdrop {
          display: none;
        }

        .psb-sidebar {
          width: ${effectiveCollapsed ? "72px" : "280px"};
          transition: width 0.18s ease;
          background: var(--bg);
          border-right: 1px solid var(--border);
          height: 100vh;
          display: flex;
          flex-direction: column;
          color: var(--text);
          box-sizing: border-box;
          overflow: visible;
        }
        @media (prefers-reduced-motion: reduce) {
          .psb-sidebar, .psb-chevron, .psb-items { transition: none !important; }
        }

        .psb-header {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 18px 16px;
          border-bottom: 1px solid var(--border);
          flex-shrink: 0;
        }
        .psb-header-mark {
          width: 32px;
          height: 32px;
          border-radius: 6px;
          background: var(--surface-raised);
          border: 1px solid var(--amber-dim);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .psb-header-text { overflow: hidden; white-space: nowrap; }
        .psb-title {
          font-family: 'Oswald', sans-serif;
          font-weight: 600;
          font-size: 15px;
          letter-spacing: 0.03em;
          text-transform: uppercase;
          color: var(--text);
          line-height: 1.1;
        }
        .psb-subtitle {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          color: var(--amber);
          letter-spacing: 0.04em;
        }

        .psb-mobile-close {
          display: none;
          margin-left: auto;
          align-items: center;
          justify-content: center;
          width: 30px;
          height: 30px;
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text-muted);
          cursor: pointer;
          flex-shrink: 0;
        }
        .psb-mobile-close:hover { color: var(--text); border-color: var(--amber-dim); }

        .psb-nav {
          flex: 1;
          overflow-y: auto;
          overflow-x: visible;
          padding: 10px;
        }
        .psb-nav::-webkit-scrollbar { width: 6px; }
        .psb-nav::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }

        .psb-no-results {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          color: var(--text-muted);
          font-size: 12px;
          text-align: center;
          padding: 28px 12px;
        }

        .psb-group { margin-bottom: 4px; position: relative; }

        .psb-group-btn {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 9px 8px;
          background: transparent;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          color: var(--text);
          text-align: left;
          text-decoration: none;
          box-sizing: border-box;
        }
        .psb-group-btn:hover { background: var(--surface); }
        .psb-group-btn:focus-visible,
        .psb-item:focus-visible,
        .psb-collapse-btn:focus-visible,
        .psb-mobile-close:focus-visible {
          outline: 2px solid var(--amber);
          outline-offset: 1px;
        }

        .psb-group-icon { flex-shrink: 0; color: var(--text-muted); position: relative; }
        .psb-group-btn:hover .psb-group-icon,
        .psb-group-btn[aria-expanded="true"] .psb-group-icon { color: var(--amber); }

        .psb-dot {
          position: absolute;
          top: -3px;
          right: -3px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--rust);
          border: 1.5px solid var(--bg);
        }

        .psb-group-label {
          font-family: 'Oswald', sans-serif;
          font-size: 12.5px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          flex: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .psb-chevron { flex-shrink: 0; color: var(--text-muted); transition: transform 0.15s ease; }
        .psb-chevron.open { transform: rotate(0deg); }
        .psb-chevron.closed { transform: rotate(-90deg); }

        .psb-items {
          padding-left: 14px;
          margin-left: 25px;
          border-left: 1px dashed var(--border);
          margin-top: 2px;
          margin-bottom: 6px;
          display: grid;
          grid-template-rows: 1fr;
          overflow: hidden;
        }

        .psb-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 7px 10px;
          border: none;
          background: transparent;
          border-radius: 5px;
          cursor: pointer;
          color: var(--text-muted);
          font-size: 12.5px;
          font-weight: 500;
          text-align: left;
          text-decoration: none;
          position: relative;
          box-sizing: border-box;
        }
        .psb-item:hover { background: var(--surface); color: var(--text); }
        .psb-item.active { background: var(--surface-raised); color: var(--text); }
        .psb-item.active::before {
          content: "";
          position: absolute;
          left: -15px;
          top: 8px;
          bottom: 8px;
          width: 2px;
          background: var(--amber);
        }

        .psb-item-icon { flex-shrink: 0; }
        .psb-item-label { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

        .psb-badge {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          font-weight: 700;
          color: #17191b;
          background: var(--rust);
          border-radius: 8px;
          min-width: 17px;
          height: 17px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0 4px;
          flex-shrink: 0;
        }

        /* Collapsed-state flyout: appears on hover/focus so items stay reachable */
        .psb-flyout {
          position: absolute;
          left: calc(100% + 8px);
          top: 0;
          min-width: 220px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.4);
          padding: 8px;
          z-index: 40;
        }
        .psb-flyout-label {
          font-family: 'Oswald', sans-serif;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--amber);
          padding: 4px 8px 8px;
        }

        .psb-footer { border-top: 1px solid var(--border); padding: 10px; flex-shrink: 0; }
        .psb-collapse-btn {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px;
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text-muted);
          cursor: pointer;
          font-family: 'Inter', sans-serif;
          font-size: 12px;
        }
        .psb-collapse-btn:hover { color: var(--text); border-color: var(--amber-dim); }

        /* Mobile: sidebar becomes a slide-in drawer regardless of collapsed state */
        @media (max-width: 880px) {
          .psb-sidebar {
            position: fixed;
            top: 0;
            left: 0;
            width: 280px !important;
            transform: translateX(${mobileOpen ? "0" : "-100%"});
            transition: transform 0.2s ease;
            z-index: 60;
          }
          .psb-backdrop {
            display: ${mobileOpen ? "block" : "none"};
            position: fixed;
            inset: 0;
            background: rgba(10, 11, 12, 0.55);
            z-index: 55;
            border: none;
            cursor: pointer;
          }
          .psb-footer { display: none; }
          .psb-mobile-close { display: flex; }
        }
      `}</style>

      <button
        className="psb-backdrop"
        aria-label="Close navigation"
        onClick={onCloseMobile}
      />

      <aside className="psb-sidebar" aria-label="Primary">
        <div className="psb-header">
          <div className="psb-header-mark">
            <Wrench size={16} color="#e2a336" />
          </div>
          {!effectiveCollapsed && (
            <div className="psb-header-text">
              <div className="psb-title">Six Gear Moto</div>
              <div className="psb-subtitle">BACK-OFFICE / RACK 01</div>
            </div>
          )}
          <button
            className="psb-mobile-close"
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="psb-nav">
          {visibleModules.length === 0 && (
            <div className="psb-no-results">
              <SearchX size={22} />
              <span>No modules or screens match "{query}".</span>
            </div>
          )}

          {visibleModules.map((mod) => {
            const ModIcon = mod.icon;
            const isOpen = isSearching ? true : openModules.has(mod.label);
            const hasBadge = mod.items.some((i) => i.badge);
            const showFlyout = effectiveCollapsed && hoveredMod === mod.label;

            return (
              <div
                className="psb-group"
                key={mod.label}
                onMouseEnter={() => effectiveCollapsed && setHoveredMod(mod.label)}
                onMouseLeave={() => effectiveCollapsed && setHoveredMod(null)}
              >
                {effectiveCollapsed ? (
                  <Link
                    href={mod.items[0]?.href}
                    className="psb-group-btn"
                    onClick={onCloseMobile}
                    onFocus={() => setHoveredMod(mod.label)}
                    onBlur={() => setHoveredMod(null)}
                    title={mod.label}
                  >
                    <span className="psb-group-icon">
                      <ModIcon size={17} />
                      {hasBadge && <span className="psb-dot" />}
                    </span>
                  </Link>
                ) : (
                  <button
                    className="psb-group-btn"
                    onClick={() => toggleModule(mod.label)}
                    aria-expanded={isOpen}
                  >
                    <span className="psb-group-icon">
                      <ModIcon size={17} />
                    </span>
                    <span className="psb-group-label">{mod.label}</span>
                    <ChevronDown size={14} className={`psb-chevron ${isOpen ? "open" : "closed"}`} />
                  </button>
                )}

                {!effectiveCollapsed && isOpen && (
                  <div className="psb-items">
                    {mod.items.map((item) => (
                      <ItemButton
                        key={item.label}
                        item={item}
                        isActive={isItemActive(item)}
                        onClick={onCloseMobile}
                      />
                    ))}
                  </div>
                )}

                {showFlyout && (
                  <div className="psb-flyout" role="menu">
                    <div className="psb-flyout-label">{mod.label}</div>
                    {mod.items.map((item) => (
                      <ItemButton
                        key={item.label}
                        item={item}
                        isActive={isItemActive(item)}
                        onClick={onCloseMobile}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="psb-footer">
          <button
            className="psb-collapse-btn"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>
    </div>
  );
}

function ItemButton({ item, isActive, onClick }) {
  const ItemIcon = item.icon;
  return (
    <Link
      href={item.href}
      className={`psb-item ${isActive ? "active" : ""}`}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
    >
      <ItemIcon size={14} className="psb-item-icon" />
      <span className="psb-item-label">{item.label}</span>
      {item.badge && <span className="psb-badge">{item.badge}</span>}
    </Link>
  );
}