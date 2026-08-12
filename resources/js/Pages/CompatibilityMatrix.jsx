import React, { useEffect, useMemo, useRef, useState } from "react";
import { Head, router } from "@inertiajs/react";
import { Search, ChevronDown, Check, Grid3x3, Car, AlertTriangle, Info, Copy, X } from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// HOW THIS PAGE WORKS (read this before touching the request logic below)
//
// 1. On load, the server picks a default category and returns:
//      categories        — every active category, for the dropdown
//      brands            — every active brand, for the brand filter
//      selectedCategoryId / selectedBrandId — current grid filter values
//      vehicles          — EVERY (make, model) pair that appears anywhere
//                           in the `compatibilities` table, grouped by
//                           make. NOT scoped to the selected category —
//                           it's the full picklist.
//      grid              — { parts, vehicles, gapVehicles } for the
//                           SELECTED category (and brand, if set) only.
//      lookup            — { make, model, year, results }, empty until a
//                           make + model is picked in "Vehicle lookup".
//
// 2. GRID: changing category OR brand does a PARTIAL reload — only
//    `grid`, `selectedCategoryId`, `selectedBrandId` refetch. Both
//    filters are sent together on every change (runGridQuery) so
//    switching one never silently drops the other. The search box is
//    CLIENT-SIDE ONLY — grid.parts is fully loaded already.
//
// 3. LOOKUP: make/model/year all feed into ONE partial reload
//    (only: ["lookup"]) fired by runLookup. Year is debounced (450ms)
//    since it's free-typed digits, not a picklist — we don't want a
//    request per keystroke. Make and model changes fire immediately.
//
// 4. A year_range on a Compatibility row is either null (the part fits
//    every year — e.g. universal fluids) or a strict "YYYY-YYYY" string
//    enforced at write time. year_range_includes() on the backend uses
//    that to filter; anything that doesn't match the strict format is
//    deliberately excluded rather than guessed at.
//
// 5. Cell color in the grid is per PART (row), not per fitment (cell) —
//    stock lives on PartVariant/Stock, not on the Compatibility row, so
//    a part's stock state is identical across every vehicle it fits.
// ---------------------------------------------------------------------

function cellKey(make, model) {
  return `${make}|${model}`;
}

function stockDot(state) {
  switch (state) {
    case "in":
      return { color: "#5dcaa5", label: "In stock" };
    case "low":
      return { color: "#e2a336", label: "Low stock" };
    case "out":
      return { color: "#c4552c", label: "Out of stock" };
    default:
      return { color: "#8f979b", label: "Unknown" };
  }
}

// A part with zero compatibilities serializes from Laravel as
// `"fitments": []` (an empty array) rather than `{}`, because PHP can't
// tell an empty associative array from an empty list. This normalizes
// both shapes to a plain object so lookups never break.
function normalizeFitments(fitments) {
  if (!fitments || Array.isArray(fitments)) return {};
  return fitments;
}

function SearchableSelect({
  value,
  onChange,
  options, // [{ value, label }]
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, query]);

  const selected = options.find((opt) => opt.value === value);

  return (
    <div className={`cmx-ssel${disabled ? " is-disabled" : ""}`} ref={containerRef}>
      <button type="button" className="cmx-ssel-trigger" disabled={disabled} onClick={() => setOpen((o) => !o)}>
        <span className={selected ? "" : "cmx-ssel-placeholder"}>{selected ? selected.label : placeholder}</span>
        <ChevronDown size={14} />
      </button>
      {open && !disabled && (
        <div className="cmx-ssel-dropdown">
          <div className="cmx-ssel-search">
            <Search size={13} />
            <input autoFocus placeholder={searchPlaceholder} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="cmx-ssel-list">
            {filtered.length === 0 ? (
              <div className="cmx-ssel-empty">No matches</div>
            ) : (
              filtered.map((opt) => (
                <button
                  type="button"
                  key={opt.value || "__empty"}
                  className={`cmx-ssel-option${opt.value === value ? " is-selected" : ""}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    setQuery("");
                  }}
                >
                  {opt.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CompatibilityMatrix({
  categories = [],
  brands = [],
  selectedCategoryId = null,
  selectedBrandId = null,
  vehicles,
  grid,
  lookup,
}) {
  const [mode, setMode] = useState(lookup?.make && lookup?.model ? "lookup" : "grid");
  const [hoverCell, setHoverCell] = useState(null);
  const [loadingGrid, setLoadingGrid] = useState(false);
  const [loadingLookup, setLoadingLookup] = useState(false);
  const [partQuery, setPartQuery] = useState("");
  const [copiedSku, setCopiedSku] = useState(null);

  const [lookupMake, setLookupMake] = useState(lookup?.make ?? "");
  const [lookupModel, setLookupModel] = useState(lookup?.model ?? "");
  const [lookupYear, setLookupYear] = useState(lookup?.year ? String(lookup.year) : "");
  const yearDebounceRef = useRef(null);

  useEffect(() => {
    return () => {
      if (yearDebounceRef.current) clearTimeout(yearDebounceRef.current);
    };
  }, []);

  const safeVehicles = vehicles ?? { makes: [], modelsByMake: {} };
  const safeGrid = grid ?? { parts: [], vehicles: [], gapVehicles: [] };
  const safeLookup = lookup ?? { make: null, model: null, year: null, results: [] };

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: c.id, label: c.name })),
    [categories]
  );

  const brandOptions = useMemo(
    () => [{ value: "", label: "All brands" }, ...brands.map((b) => ({ value: b.id, label: b.name }))],
    [brands]
  );

  const selectedCategoryName = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId)?.name ?? "",
    [categories, selectedCategoryId]
  );

  const makeOptions = useMemo(
    () => (safeVehicles.makes ?? []).map((m) => ({ value: m, label: m })),
    [safeVehicles.makes]
  );

  const modelOptions = useMemo(() => {
    if (!lookupMake) return [];
    const models = safeVehicles.modelsByMake?.[lookupMake] ?? [];
    return models.map((m) => ({ value: m, label: m }));
  }, [lookupMake, safeVehicles.modelsByMake]);

  // --- Grid filters -------------------------------------------------

  const runGridQuery = (nextCategoryId, nextBrandId) => {
    setLoadingGrid(true);
    router.get(
      route("inventory.compatibility-matrix"),
      { category_id: nextCategoryId || undefined, brand_id: nextBrandId || undefined },
      {
        preserveState: true,
        preserveScroll: true,
        only: ["grid", "selectedCategoryId", "selectedBrandId"],
        onFinish: () => setLoadingGrid(false),
      }
    );
  };

  const handleCategoryChange = (categoryId) => runGridQuery(categoryId, selectedBrandId);
  const handleBrandChange = (brandId) => runGridQuery(selectedCategoryId, brandId);

  const visibleParts = useMemo(() => {
    const q = partQuery.trim().toLowerCase();
    if (!q) return safeGrid.parts;
    return safeGrid.parts.filter(
      (part) => part.name.toLowerCase().includes(q) || part.sku.toLowerCase().includes(q)
    );
  }, [safeGrid.parts, partQuery]);

  // --- Vehicle lookup -------------------------------------------------

  const runLookup = (make, model, year) => {
    if (!make || !model) return;
    setLoadingLookup(true);
    router.get(
      route("inventory.compatibility-matrix"),
      { vehicle_make: make, vehicle_model: model, vehicle_year: year || undefined },
      {
        preserveState: true,
        preserveScroll: true,
        only: ["lookup"],
        onFinish: () => setLoadingLookup(false),
      }
    );
  };

  const handleMakeChange = (make) => {
    setLookupMake(make);
    setLookupModel("");
    // Changing the make invalidates the model, so there's nothing to
    // look up yet — wait for handleModelChange.
  };

  const handleModelChange = (model) => {
    setLookupModel(model);
    runLookup(lookupMake, model, lookupYear);
  };

  const handleYearChange = (raw) => {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    setLookupYear(digits);

    if (yearDebounceRef.current) clearTimeout(yearDebounceRef.current);
    yearDebounceRef.current = setTimeout(() => {
      if (lookupMake && lookupModel && (digits.length === 4 || digits.length === 0)) {
        runLookup(lookupMake, lookupModel, digits);
      }
    }, 450);
  };

  const clearYear = () => {
    setLookupYear("");
    if (yearDebounceRef.current) clearTimeout(yearDebounceRef.current);
    if (lookupMake && lookupModel) runLookup(lookupMake, lookupModel, "");
  };

  const copySku = async (sku) => {
    try {
      await navigator.clipboard.writeText(sku);
      setCopiedSku(sku);
      setTimeout(() => setCopiedSku((current) => (current === sku ? null : current)), 1500);
    } catch {
      // Clipboard API unavailable (non-secure context, older browser) —
      // fail quietly rather than throw in front of a staffer mid-lookup.
    }
  };

  // Group lookup results by category so a 20-result list from a
  // 100+-category catalog reads as sections, not a wall of rows.
  const groupedLookupResults = useMemo(() => {
    const groups = new Map();
    for (const r of safeLookup.results) {
      const key = r.category ?? "Uncategorized";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }
    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, results]) => ({
        category,
        results: results.sort((a, b) => a.name.localeCompare(b.name)),
      }));
  }, [safeLookup.results]);

  return (
    <div className="cmx-root">
      <Head title="Compatibility Matrix"/>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

        .cmx-root {
          --bg: #17191b;
          --surface: #1e2224;
          --surface-raised: #262b2e;
          --border: #33383b;
          --text: #eae7e0;
          --text-muted: #8f979b;
          --amber: #e2a336;
          --amber-dim: #6b552a;
          --rust: #c4552c;
          --green: #5dcaa5;
          font-family: 'Inter', sans-serif;
          background: var(--bg);
          color: var(--text);
          min-height: 100vh;
          box-sizing: border-box;
          padding: 28px 32px;
        }
        .cmx-root * { box-sizing: border-box; }

        .cmx-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          margin-bottom: 22px;
          gap: 16px;
          flex-wrap: wrap;
        }
        .cmx-eyebrow {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.06em;
          color: var(--amber);
          margin-bottom: 6px;
        }
        .cmx-title {
          font-family: 'Oswald', sans-serif;
          font-weight: 600;
          font-size: 24px;
          text-transform: uppercase;
          letter-spacing: 0.02em;
        }
        .cmx-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }

        .cmx-mode-toggle {
          display: inline-flex;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 3px;
          gap: 3px;
        }
        .cmx-mode-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          background: transparent;
          border: none;
          color: var(--text-muted);
          font-size: 12.5px;
          font-weight: 500;
          padding: 8px 14px;
          border-radius: 6px;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
        }
        .cmx-mode-btn.is-active { background: var(--amber); color: #201803; }
        .cmx-mode-btn:not(.is-active):hover { color: var(--text); }

        .cmx-toolbar { display: flex; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; align-items: flex-start; }

        .cmx-search {
          flex: 1;
          min-width: 220px;
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 0 12px;
          height: 38px;
        }
        .cmx-search input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          color: var(--text);
          font-size: 13px;
          font-family: 'Inter', sans-serif;
        }
        .cmx-search input::placeholder { color: var(--text-muted); }

        .cmx-year-field {
          position: relative;
          width: 120px;
        }
        .cmx-year-field input {
          width: 100%;
          height: 38px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text);
          font-size: 13px;
          font-family: 'JetBrains Mono', monospace;
          padding: 0 30px 0 12px;
        }
        .cmx-year-field input:focus { outline: none; border-color: var(--amber-dim); }
        .cmx-year-field input::placeholder { color: var(--text-muted); font-family: 'Inter', sans-serif; }
        .cmx-year-clear {
          position: absolute;
          right: 8px;
          top: 50%;
          transform: translateY(-50%);
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          display: flex;
        }
        .cmx-year-clear:hover { color: var(--text); }

        .cmx-ssel { position: relative; min-width: 190px; }
        .cmx-ssel.is-disabled { opacity: 0.5; }
        .cmx-ssel-trigger {
          width: 100%; height: 38px; display: flex; align-items: center; justify-content: space-between;
          gap: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: 6px;
          color: var(--text); font-size: 13px; padding: 0 10px; font-family: 'Inter', sans-serif; cursor: pointer;
        }
        .cmx-ssel-trigger:disabled { cursor: not-allowed; }
        .cmx-ssel-trigger:hover:not(:disabled) { border-color: var(--amber-dim); }
        .cmx-ssel-placeholder { color: var(--text-muted); }
        .cmx-ssel-dropdown {
          position: absolute; top: calc(100% + 4px); left: 0; width: 100%; min-width: 220px;
          background: var(--surface-raised); border: 1px solid var(--border); border-radius: 8px;
          z-index: 40; box-shadow: 0 10px 24px rgba(0,0,0,0.4); overflow: hidden;
        }
        .cmx-ssel-search { display: flex; align-items: center; gap: 6px; padding: 9px 10px; border-bottom: 1px solid var(--border); color: var(--text-muted); }
        .cmx-ssel-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 12.5px; font-family: 'Inter', sans-serif; }
        .cmx-ssel-list { max-height: 220px; overflow-y: auto; padding: 4px; }
        .cmx-ssel-option { width: 100%; text-align: left; background: transparent; border: none; color: var(--text); font-size: 13px; padding: 8px 9px; border-radius: 5px; cursor: pointer; font-family: 'Inter', sans-serif; }
        .cmx-ssel-option:hover { background: var(--surface); }
        .cmx-ssel-option.is-selected { color: var(--amber); font-weight: 600; }
        .cmx-ssel-empty { padding: 14px 10px; text-align: center; color: var(--text-muted); font-size: 12.5px; }

        .cmx-explainer {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          background: rgba(226,163,54,0.08);
          border: 1px solid rgba(226,163,54,0.22);
          color: var(--text-muted);
          border-radius: 8px;
          padding: 10px 13px;
          font-size: 12px;
          line-height: 1.5;
          margin-bottom: 14px;
        }
        .cmx-explainer svg { flex-shrink: 0; margin-top: 1px; color: var(--amber); }
        .cmx-explainer b { color: var(--text); }

        .cmx-gap-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          background: rgba(196,85,44,0.1);
          border: 1px solid rgba(196,85,44,0.28);
          color: #e08a63;
          border-radius: 8px;
          padding: 11px 14px;
          font-size: 12.5px;
          margin-bottom: 16px;
        }
        .cmx-gap-banner b { color: #f0a884; }

        .cmx-legend {
          display: flex;
          gap: 18px;
          margin-bottom: 14px;
          flex-wrap: wrap;
        }
        .cmx-legend-item { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); }
        .cmx-legend-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; display: inline-block; }
        .cmx-legend-dash { width: 12px; height: 1px; border-top: 1px dashed var(--text-muted); flex-shrink: 0; }

        .cmx-grid-wrap {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          overflow: auto;
          max-width: 100%;
          position: relative;
          min-height: 120px;
        }
        .cmx-grid-loading {
          position: absolute;
          inset: 0;
          background: rgba(23,25,27,0.55);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
          font-size: 12.5px;
          z-index: 15;
        }
        table.cmx-grid { border-collapse: collapse; font-size: 12.5px; min-width: 100%; }
        table.cmx-grid thead th {
          position: sticky; top: 0;
          background: var(--surface-raised);
          text-align: center;
          padding: 10px 12px;
          font-weight: 500;
          font-size: 11px;
          color: var(--text-muted);
          border-bottom: 1px solid var(--border);
          white-space: nowrap;
          z-index: 5;
        }
        table.cmx-grid thead th.cmx-part-header {
          position: sticky; left: 0; top: 0; z-index: 6;
          text-align: left;
          background: var(--surface-raised);
          min-width: 220px;
        }
        table.cmx-grid tbody th.cmx-row-label {
          position: sticky; left: 0;
          background: var(--surface);
          text-align: left;
          padding: 10px 12px;
          font-weight: 500;
          border-right: 1px solid var(--border);
          border-bottom: 1px solid var(--border);
          white-space: nowrap;
          z-index: 3;
        }
        table.cmx-grid tbody th.cmx-row-label .cmx-row-sku {
          display: block;
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          color: var(--text-muted);
          font-weight: 400;
          margin-top: 2px;
        }
        table.cmx-grid tbody td {
          text-align: center;
          padding: 10px 12px;
          border-bottom: 1px solid var(--border);
          cursor: default;
          position: relative;
        }
        .cmx-cell-gap {
          width: 10px; height: 10px; margin: 0 auto;
          border: 1px dashed var(--border);
          border-radius: 2px;
        }
        .cmx-cell-check { display: inline-flex; align-items: center; justify-content: center; }
        .cmx-tooltip {
          position: absolute;
          bottom: calc(100% + 6px);
          left: 50%;
          transform: translateX(-50%);
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 6px 9px;
          font-size: 11px;
          white-space: nowrap;
          color: var(--text);
          box-shadow: 0 6px 16px rgba(0,0,0,0.4);
          z-index: 10;
        }

        .cmx-empty {
          padding: 40px 20px;
          text-align: center;
          color: var(--text-muted);
        }
        .cmx-empty svg { margin-bottom: 10px; opacity: 0.6; }
        .cmx-empty-title { font-size: 13.5px; color: var(--text); margin-bottom: 4px; }
        .cmx-empty-sub { font-size: 12px; }

        .cmx-lookup-panel {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 20px;
          position: relative;
          min-height: 120px;
        }

        .cmx-lookup-group + .cmx-lookup-group { margin-top: 18px; }
        .cmx-lookup-group-title {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          letter-spacing: 0.05em;
          color: var(--amber);
          text-transform: uppercase;
          margin-bottom: 8px;
        }

        table.cmx-lookup-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        table.cmx-lookup-table thead tr { border-bottom: 1px solid var(--border); }
        table.cmx-lookup-table th {
          text-align: left; padding: 10px 12px; color: var(--text-muted);
          font-weight: 500; font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.04em;
        }
        table.cmx-lookup-table th.num, table.cmx-lookup-table td.num { text-align: right; }
        table.cmx-lookup-table td { padding: 12px; border-bottom: 1px solid var(--border); vertical-align: middle; }
        .cmx-lookup-part { font-weight: 500; }
        .cmx-lookup-sku-row { display: flex; align-items: center; gap: 6px; margin-top: 2px; }
        .cmx-lookup-sku { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--text-muted); }
        .cmx-copy-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          display: flex;
          align-items: center;
          padding: 1px;
        }
        .cmx-copy-btn:hover { color: var(--amber); }
        .cmx-copy-btn.is-copied { color: var(--green); }
        .cmx-lookup-years { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
        .cmx-stock-pill { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; }
      `}</style>

      <div className="cmx-header">
        <div>
          <div className="cmx-eyebrow">FITMENT &amp; COVERAGE</div>
          <div className="cmx-title">Compatibility matrix</div>
          <div className="cmx-subtitle">
            {mode === "grid"
              ? `${visibleParts.length} of ${safeGrid.parts.length} part${safeGrid.parts.length === 1 ? "" : "s"} in ${selectedCategoryName || "this category"} × ${safeGrid.vehicles.length} vehicle model${safeGrid.vehicles.length === 1 ? "" : "s"} in your catalog`
              : "Look up which parts fit a specific make, model, and year"}
          </div>
        </div>
        <div className="cmx-mode-toggle">
          <button type="button" className={`cmx-mode-btn${mode === "grid" ? " is-active" : ""}`} onClick={() => setMode("grid")}>
            <Grid3x3 size={14} /> Coverage grid
          </button>
          <button type="button" className={`cmx-mode-btn${mode === "lookup" ? " is-active" : ""}`} onClick={() => setMode("lookup")}>
            <Car size={14} /> Vehicle lookup
          </button>
        </div>
      </div>

      {mode === "grid" ? (
        <>
          <div className="cmx-toolbar">
            <div className="cmx-search">
              <Search size={15} color="#8f979b" />
              <input
                placeholder="Search parts by name or SKU"
                value={partQuery}
                onChange={(e) => setPartQuery(e.target.value)}
              />
            </div>
            <SearchableSelect
              value={selectedCategoryId ?? ""}
              onChange={handleCategoryChange}
              options={categoryOptions}
              placeholder="Select category"
              searchPlaceholder="Search categories…"
            />
            <SearchableSelect
              value={selectedBrandId ?? ""}
              onChange={handleBrandChange}
              options={brandOptions}
              placeholder="All brands"
              searchPlaceholder="Search brands…"
            />
          </div>

          <div className="cmx-explainer">
            <Info size={14} />
            <span>
              Rows are <b>active parts in {selectedCategoryName || "the selected category"}</b>
              {selectedBrandId && <> from the selected brand</>}. Columns are{" "}
              <b>every vehicle model in your catalog</b>, not just ones this category already fits — that's what
              lets a column with no checkmarks anywhere mean something: nobody has linked a part in this category
              to that vehicle yet.
            </span>
          </div>

          {safeGrid.gapVehicles.length > 0 && (
            <div className="cmx-gap-banner">
              <AlertTriangle size={15} />
              <span>
                <b>{safeGrid.gapVehicles.length} model{safeGrid.gapVehicles.length > 1 ? "s" : ""}</b> have no{" "}
                {selectedCategoryName || "part in this category"} compatibility on file yet:{" "}
                {safeGrid.gapVehicles.map((v) => `${v.vehicle_make} ${v.vehicle_model}`).join(", ")}.
              </span>
            </div>
          )}

          <div className="cmx-legend">
            <div className="cmx-legend-item"><span className="cmx-legend-dot" style={{ background: "#5dcaa5" }} /> Part in stock</div>
            <div className="cmx-legend-item"><span className="cmx-legend-dot" style={{ background: "#e2a336" }} /> Part low stock</div>
            <div className="cmx-legend-item"><span className="cmx-legend-dot" style={{ background: "#c4552c" }} /> Part out of stock</div>
            <div className="cmx-legend-item"><span className="cmx-legend-dash" /> No fitment recorded for this part</div>
          </div>

          <div className="cmx-grid-wrap">
            {loadingGrid && <div className="cmx-grid-loading">Loading…</div>}
            {safeGrid.parts.length === 0 ? (
              <div className="cmx-empty">
                <Info size={22} />
                <div className="cmx-empty-title">No active parts match this filter yet</div>
                <div className="cmx-empty-sub">Add a part under this category (and brand, if selected) from the masterfile to see it here.</div>
              </div>
            ) : visibleParts.length === 0 ? (
              <div className="cmx-empty">
                <Search size={22} />
                <div className="cmx-empty-title">No parts match "{partQuery}"</div>
                <div className="cmx-empty-sub">Try a different name or SKU, or clear the search box.</div>
              </div>
            ) : (
              <table className="cmx-grid">
                <thead>
                  <tr>
                    <th className="cmx-part-header">Part</th>
                    {safeGrid.vehicles.map((v) => (
                      <th key={cellKey(v.vehicle_make, v.vehicle_model)}>
                        {v.vehicle_make}<br />{v.vehicle_model}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleParts.map((part) => {
                    const dot = stockDot(part.stock_state);
                    const fitments = normalizeFitments(part.fitments);
                    return (
                      <tr key={part.id}>
                        <th className="cmx-row-label">
                          {part.name}
                          <span className="cmx-row-sku">{part.sku}</span>
                        </th>
                        {safeGrid.vehicles.map((v) => {
                          const key = cellKey(v.vehicle_make, v.vehicle_model);
                          const fitment = fitments[key];
                          const cellId = `${part.id}|${key}`;
                          if (!fitment) {
                            return (
                              <td key={key}>
                                <div className="cmx-cell-gap" />
                              </td>
                            );
                          }
                          return (
                            <td key={key} onMouseEnter={() => setHoverCell(cellId)} onMouseLeave={() => setHoverCell(null)}>
                              <span className="cmx-cell-check">
                                <Check size={14} color={dot.color} strokeWidth={3} />
                              </span>
                              {hoverCell === cellId && (
                                <div className="cmx-tooltip">
                                  {dot.label} &middot; fits {fitment.year_range || "unspecified years"}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="cmx-toolbar">
            <SearchableSelect
              value={lookupMake}
              onChange={handleMakeChange}
              options={makeOptions}
              placeholder="Select make"
              searchPlaceholder="Search makes…"
            />
            <SearchableSelect
              value={lookupModel}
              onChange={handleModelChange}
              options={modelOptions}
              placeholder={lookupMake ? "Select model" : "Select a make first"}
              searchPlaceholder="Search models…"
              disabled={!lookupMake}
            />
            <div className="cmx-year-field">
              <input
                placeholder="Year (optional)"
                inputMode="numeric"
                maxLength={4}
                value={lookupYear}
                onChange={(e) => handleYearChange(e.target.value)}
                disabled={!lookupModel}
              />
              {lookupYear && (
                <button type="button" className="cmx-year-clear" onClick={clearYear} title="Clear year">
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="cmx-explainer">
            <Info size={14} />
            <span>
              Pick a make, then a model. Add a <b>year</b> to narrow results to parts whose fitment actually
              covers that model year — parts with no year range on file (like universal fluids) always show
              regardless of year. Results come from <b>any category</b>, not just what's open in the coverage grid.
            </span>
          </div>

          <div className="cmx-lookup-panel">
            {loadingLookup && <div className="cmx-grid-loading">Loading…</div>}
            {!lookupMake || !lookupModel ? (
              <div className="cmx-empty">
                <Info size={22} />
                <div className="cmx-empty-title">Pick a make and model</div>
                <div className="cmx-empty-sub">Compatible parts will list here once both are selected.</div>
              </div>
            ) : safeLookup.results.length === 0 ? (
              <div className="cmx-empty">
                <AlertTriangle size={22} />
                <div className="cmx-empty-title">
                  No parts on file for {lookupMake} {lookupModel}{lookupYear ? ` (${lookupYear})` : ""}
                </div>
                <div className="cmx-empty-sub">
                  {lookupYear
                    ? "Try clearing the year — a broader fitment may still exist for this model."
                    : "Add a compatibility entry from the part's edit panel to close this gap."}
                </div>
              </div>
            ) : (
              groupedLookupResults.map((group) => (
                <div className="cmx-lookup-group" key={group.category}>
                  <div className="cmx-lookup-group-title">
                    {group.category} &middot; {group.results.length}
                  </div>
                  <table className="cmx-lookup-table">
                    <thead>
                      <tr>
                        <th>Part</th>
                        <th className="num">Price</th>
                        <th>Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.results.map((r) => {
                        const dot = stockDot(r.stock_state);
                        const priceLabel =
                          r.price_min === r.price_max
                            ? `₱${Number(r.price_min).toLocaleString()}`
                            : `₱${Number(r.price_min).toLocaleString()}–${Number(r.price_max).toLocaleString()}`;
                        return (
                          <tr key={r.part_id}>
                            <td>
                              <div className="cmx-lookup-part">{r.name}</div>
                              <div className="cmx-lookup-sku-row">
                                <span className="cmx-lookup-sku">{r.sku}</span>
                                <button
                                  type="button"
                                  className={`cmx-copy-btn${copiedSku === r.sku ? " is-copied" : ""}`}
                                  onClick={() => copySku(r.sku)}
                                  title="Copy SKU"
                                >
                                  {copiedSku === r.sku ? <Check size={12} /> : <Copy size={12} />}
                                </button>
                              </div>
                              {r.year_ranges?.length > 0 && (
                                <div className="cmx-lookup-years">Fits: {r.year_ranges.join(", ")}</div>
                              )}
                            </td>
                            <td className="num">{priceLabel}</td>
                            <td>
                              <span className="cmx-stock-pill">
                                <span className="cmx-legend-dot" style={{ background: dot.color }} />
                                {dot.label} ({r.total_stock})
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

CompatibilityMatrix.layout = (page) => <AdminLayout children={page} />;