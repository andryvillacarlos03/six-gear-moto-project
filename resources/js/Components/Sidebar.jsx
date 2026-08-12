import React, { useEffect, useState } from "react";
import { Link, usePage } from "@inertiajs/react";
import { cn, can } from "@/tools/tools";
import {
  ShieldCheck,
  UserCog,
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
  Repeat,
  Gauge,
  BellRing,
  TrendingUp,
  Table,
  Wrench,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  SearchX,
  X,
} from "lucide-react";

// ---- Data model with permissions matching backend seeders ----
const RAW_MODULES = [
  {
    label: "User & Access",
    icon: ShieldCheck,
    routePrefix: "user-access",
    items: [
      { label: "User Account Administration", icon: UserCog, route: "users.index", permission: "manage_users" },
      { label: "System Logs", icon: ScrollText, route: "system-logs.index", permission: "view_activity_logs" },
    ],
  },
  {
    label: "Inventory & Catalog",
    icon: Boxes,
    routePrefix: "inventory",
    items: [
      { label: "Parts Masterfile", icon: Boxes, route: "inventory.master-file", permission: "view_catalog" },
      { label: "Compatibility Matrix", icon: GitBranch, route: "inventory.compatibility-matrix", permission: "manage_compatibility" },
      { label: "Category & Brand Setup", icon: Tags, route: "inventory.catalog-setup", permission: "view_catalog" },
      { label: "Stock Adjustment Ledger", icon: ClipboardEdit, route: "inventory.stock-adjustments.index", permission: "adjust_stock" },
      { label: "Barcode Generation", icon: Barcode, route: "inventory.barcode-generation", permission: "view_catalog" },
    ],
  },
  {
    label: "Procurement & Suppliers",
    icon: Truck,
    routePrefix: "procurement",
    items: [
      { label: "Supplier Directory", icon: BookUser, route: "supplier-directory.index", permission: "view_suppliers" },
      { label: "Purchase Order Creation", icon: FileText, route: "purchase-orders.index", permission: "create_po" },
      { label: "Goods Receipt (Grx)", icon: PackageCheck, route: "goods-receipt.index", permission: "receive_delivery" },
      { label: "Return to Vendor (RTV)", icon: Undo2, route: "return-vendor.index", permission: "receive_delivery" },
    ],
  },
  {
    label: "Point of Sale",
    icon: ScanBarcode,
    routePrefix: "pos",
    items: [
      { label: "POS Terminal", icon: ScanBarcode, route: "pos.index", permission: "process_sales" },
      { label: "Returns & Exchanges", icon: Repeat, route: "return-exchanges.index", permission: "process_returns" },
    ],
  },
  {
    label: "Analytics & Reporting",
    icon: Gauge,
    routePrefix: "analytics",
    items: [
      { label: "Executive Dashboard", icon: Gauge, route: "analytics.dashboard", permission: "view_reports" },
      { label: "Reorder & Low Stock Alerts", icon: BellRing, route: "analytics.low-stock",permission: "view_reports" },
      { label: "Movement Analysis", icon: TrendingUp, route: "analytics.movement", permission: "view_reports" },
      { label: "Sales Ledgers", icon: Table, route: "analytics.sales-ledger", permission: "view_reports" },
    ],
  },
];

export const MODULES = RAW_MODULES;

function moduleOfCurrentRoute(modules) {
  const current = typeof route === "function" ? route().current() : null;
  if (!current) return undefined;
  return modules.find((m) => current.startsWith(`${m.routePrefix}.`))?.label;
}

export default function PartsShopSidebar({
  collapsed = false,
  onToggleCollapsed = () => {},
  mobileOpen = false,
  onCloseMobile = () => {},
  query = "",
}) {
  const { url, auth } = usePage().props;
  const userPermissions = auth?.user?.permissions ?? [];

  // Filter modules and items using can() from tools.js
  const permittedModules = RAW_MODULES.map((mod) => {
    const items = mod.items.filter(
      (item) => !item.permission || can(item.permission, userPermissions)
    );
    return { ...mod, items };
  }).filter((mod) => mod.items.length > 0);

  const isItemActive = (item) => (typeof route === "function" ? route().current(item.route) : false);

  const [openModules, setOpenModules] = useState(
    () => new Set([moduleOfCurrentRoute(permittedModules), "Point of Sale"].filter(Boolean))
  );
  const [hoveredMod, setHoveredMod] = useState(null);

  const effectiveCollapsed = mobileOpen ? false : collapsed;

  useEffect(() => {
    const modLabel = moduleOfCurrentRoute(permittedModules);
    if (modLabel) setOpenModules((prev) => new Set(prev).add(modLabel));
  }, [url]);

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
    ? permittedModules
        .map((mod) => {
          const modMatches = mod.label.toLowerCase().includes(q);
          const items = modMatches
            ? mod.items
            : mod.items.filter((i) => i.label.toLowerCase().includes(q));
          return { ...mod, items };
        })
        .filter((mod) => mod.items.length > 0)
    : permittedModules;

  const toggleModule = (label) => {
    setOpenModules((prev) => {
      const next = new Set(prev);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });
  };

  return (
    <div className={cn("psb-root")}>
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
        className={cn("psb-backdrop")}
        aria-label="Close navigation"
        onClick={onCloseMobile}
      />

      <aside className={cn("psb-sidebar")} aria-label="Primary">
        <div className={cn("psb-header")}>
          <div className={cn("psb-header-mark")}>
            <Wrench size={16} color="#e2a336" />
          </div>
          {!effectiveCollapsed && (
            <div className={cn("psb-header-text")}>
              <div className={cn("psb-title")}>Six Gear Moto</div>
              <div className={cn("psb-subtitle")}>BACK-OFFICE / RACK 01</div>
            </div>
          )}
          <button
            className={cn("psb-mobile-close")}
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className={cn("psb-nav")}>
          {visibleModules.length === 0 && (
            <div className={cn("psb-no-results")}>
              <SearchX size={22} />
              <span>No accessible modules or screens match "{query}".</span>
            </div>
          )}

          {visibleModules.map((mod) => {
            const ModIcon = mod.icon;
            const isOpen = isSearching ? true : openModules.has(mod.label);
            const hasBadge = mod.items.some((i) => i.badge);
            const showFlyout = effectiveCollapsed && hoveredMod === mod.label;

            return (
              <div
                className={cn("psb-group")}
                key={mod.label}
                onMouseEnter={() => effectiveCollapsed && setHoveredMod(mod.label)}
                onMouseLeave={() => effectiveCollapsed && setHoveredMod(null)}
              >
                {effectiveCollapsed ? (
                  <Link
                    href={route(mod.items[0]?.route)}
                    className={cn("psb-group-btn")}
                    onClick={onCloseMobile}
                    onFocus={() => setHoveredMod(mod.label)}
                    onBlur={() => setHoveredMod(null)}
                    title={mod.label}
                  >
                    <span className={cn("psb-group-icon")}>
                      <ModIcon size={17} />
                      {hasBadge && <span className={cn("psb-dot")} />}
                    </span>
                  </Link>
                ) : (
                  <button
                    className={cn("psb-group-btn")}
                    onClick={() => toggleModule(mod.label)}
                    aria-expanded={isOpen}
                  >
                    <span className={cn("psb-group-icon")}>
                      <ModIcon size={17} />
                    </span>
                    <span className={cn("psb-group-label")}>{mod.label}</span>
                    <ChevronDown size={14} className={cn("psb-chevron", isOpen ? "open" : "closed")} />
                  </button>
                )}

                {!effectiveCollapsed && isOpen && (
                  <div className={cn("psb-items")}>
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
                  <div className={cn("psb-flyout")} role="menu">
                    <div className={cn("psb-flyout-label")}>{mod.label}</div>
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

        <div className={cn("psb-footer")}>
          <button
            className={cn("psb-collapse-btn")}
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
      href={route(item.route)}
      className={cn("psb-item", isActive && "active")}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
    >
      <ItemIcon size={14} className={cn("psb-item-icon")} />
      <span className={cn("psb-item-label")}>{item.label}</span>
      {item.badge && <span className={cn("psb-badge")}>{item.badge}</span>}
    </Link>
  );
}