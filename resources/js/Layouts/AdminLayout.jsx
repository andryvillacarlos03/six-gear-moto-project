import React, { useMemo, useState } from "react";
import { usePage } from "@inertiajs/react";
import PartsShopSidebar, { MODULES } from "@/Components/Sidebar";
import Topbar from "@/Components/Topbar";

const MOBILE_BREAKPOINT = "(max-width: 880px)";

export default function AdminLayout({ children }) {
  const { auth } = usePage().props;
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");

  // One button (in the topbar) drives two different behaviors depending on
  // viewport: collapse-to-icons on desktop, slide-in drawer on mobile.
  const toggleNav = () => {
    const isMobile = typeof window !== "undefined" && window.matchMedia(MOBILE_BREAKPOINT).matches;
    if (isMobile) setMobileOpen((o) => !o);
    else setCollapsed((c) => !c);
  };

  // Derive the breadcrumb and alert counts dynamically from current route & MODULES data
  const { breadcrumb, alertCount, alertSummary } = useMemo(() => {
    let moduleLabel = "Dashboard";
    let itemLabel = "Overview";
    let count = 0;
    let summary = "";

    const currentRoute = typeof route === "function" ? route().current() : null;

    for (const mod of MODULES) {
      const match = mod.items.find((i) => (currentRoute ? route().current(i.route) : false));
      if (match) {
        moduleLabel = mod.label;
        itemLabel = match.label;
      }
      const flagged = mod.items.find((i) => i.badge);
      if (flagged) {
        count += flagged.badge;
        summary = flagged.label;
      }
    }

    return {
      breadcrumb: { moduleLabel, itemLabel },
      alertCount: count,
      alertSummary: summary,
    };
  }, []);

  return (
    <div className="al-root">
      <style>{`
        .al-root {
          --bg: #17191b;
          --content-surface: #1e2224;
          --border: #33383b;
          --text: #eae7e0;
          --text-muted: #8f979b;
          --amber: #e2a336;
          font-family: 'Inter', sans-serif;
          height: 100vh;
          width: 100%;
          display: flex;
          background: var(--bg);
          overflow: hidden;
          box-sizing: border-box;
        }
        .al-skip-link {
          position: absolute;
          top: -40px;
          left: 8px;
          background: var(--amber);
          color: #17191b;
          font-weight: 600;
          font-size: 13px;
          padding: 8px 12px;
          border-radius: 6px;
          z-index: 100;
          transition: top 0.15s ease;
        }
        .al-skip-link:focus { top: 8px; }

        .al-main {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          height: 100vh;
        }
        .al-content {
          flex: 1;
          overflow-y: auto;
          padding: 22px;
          box-sizing: border-box;
        }
        .al-content-card {
          background: var(--content-surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          min-height: 100%;
          box-sizing: border-box;
          padding: 24px;
          color: var(--text);
          animation: al-fade 0.15s ease;
        }
        @keyframes al-fade {
          from { opacity: 0; transform: translateY(2px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .al-content-card { animation: none; }
        }
        .al-placeholder-eyebrow {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          color: var(--amber);
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .al-placeholder-title {
          font-family: 'Oswald', sans-serif;
          font-size: 22px;
          font-weight: 600;
          margin-top: 4px;
        }
        .al-placeholder-body {
          color: var(--text-muted);
          font-size: 13px;
          margin-top: 10px;
          line-height: 1.5;
          max-width: 520px;
        }
      `}</style>

      <a className="al-skip-link" href="#al-main-content">Skip to content</a>

      <PartsShopSidebar
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        query={query}
      />

      <div className="al-main">
        <Topbar
          onToggleNav={toggleNav}
          breadcrumb={breadcrumb}
          alertCount={alertCount}
          alertSummary={alertSummary}
          auth={auth}
          searchValue={query}
          onSearchChange={setQuery}
        />

        <main className="al-content" id="al-main-content">
          {children ? (
            children
          ) : (
            <div className="al-content-card">
              <div className="al-placeholder-eyebrow">{breadcrumb.moduleLabel}</div>
              <div className="al-placeholder-title">{breadcrumb.itemLabel}</div>
              <div className="al-placeholder-body">
                Pass a page component as <code>children</code> to AdminLayout
                to render "{breadcrumb.itemLabel}" here. The sidebar and
                topbar stay in sync automatically as the user navigates.
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}