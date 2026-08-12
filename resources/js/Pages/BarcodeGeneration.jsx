import React, { useEffect, useMemo, useState } from "react";
import { Head, router, usePage } from "@inertiajs/react";
import {
  Search,
  Barcode as BarcodeIcon,
  Printer,
  RefreshCw,
  Check,
  AlertCircle,
  Tag,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// BARCODE GENERATION
//
// Two halves: a selection list on the left (search/filter part variants,
// see which already have a barcode) and a live label-sheet preview on
// the right that reflects exactly what would print.
//
// Data comes from InventoryManagementController@barcode_generation via
// InventoryManagementServices@barcode_generation_page (id, sku, barcode,
// part display name, brand name, selling price).
//
// "Generate barcodes for selected" POSTs the selected variant IDs to
// inventory.barcode-generation.generate, which assigns a deterministic
// "480" + sequence code (traceable/incremental, not random digits) and
// persists it to part_variants.barcode. The redirect-back reloads this
// page's props so the list reflects what's actually in the database.
//
// The rendered "barcode" is still a cosmetic bar pattern derived from
// the code string, NOT a real Code128/EAN encoding — good enough to
// preview layout, but swap in an actual barcode library (e.g. bwip-js
// or JsBarcode) before this prints anything a scanner needs to read.
//
// "Print labels" opens the browser print dialog on the label sheet
// only; a production version would likely render a dedicated print
// route/PDF instead so label size is exact regardless of printer
// margins.
// ---------------------------------------------------------------------

const LABEL_SIZES = {
  small: { label: "Small · 40×20mm", w: 130, h: 66 },
  medium: { label: "Medium · 50×30mm", w: 160, h: 96 },
  large: { label: "Large · 70×40mm", w: 220, h: 128 },
};

// Deterministic pseudo-barcode pattern purely for visual preview —
// not a real symbology. Same code always renders the same pattern.
function barPattern(code) {
  const bars = [];
  let seed = 0;
  for (let i = 0; i < code.length; i++) seed = (seed * 31 + code.charCodeAt(i)) % 997;
  for (let i = 0; i < 28; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const width = 1 + (seed % 3);
    bars.push(width);
  }
  return bars;
}

function BarcodeSvg({ code, height = 34 }) {
  const bars = useMemo(() => barPattern(code), [code]);
  const totalWidth = bars.reduce((s, w) => s + w, 0) * 2;
  let x = 0;
  return (
    <svg viewBox={`0 0 ${totalWidth} ${height}`} className="bcg-barcode-svg" preserveAspectRatio="none">
      <rect x="0" y="0" width={totalWidth} height={height} fill="#ffffff" />
      {bars.map((w, i) => {
        const bar = i % 2 === 0 ? (
          <rect key={i} x={x} y="0" width={w} height={height} fill="#141617" />
        ) : null;
        x += w;
        return bar;
      })}
    </svg>
  );
}

function StatusPill({ hasBarcode }) {
  return hasBarcode ? (
    <span className="bcg-status has">
      <Check size={11} /> Assigned
    </span>
  ) : (
    <span className="bcg-status missing">
      <AlertCircle size={11} /> Missing
    </span>
  );
}

export default function BarcodeGeneration() {
  const { variants: pageVariants } = usePage().props;
  const [variants, setVariants] = useState(pageVariants ?? []);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | missing | has
  const [selected, setSelected] = useState(new Set());
  const [isGenerating, setIsGenerating] = useState(false);

  const [labelSize, setLabelSize] = useState("medium");
  const [itemCopies, setItemCopies] = useState({}); // per-item overrides: { [variantId]: number }
  const [defaultCopies, setDefaultCopies] = useState(1); // used for any item without an override
  const [showPrice, setShowPrice] = useState(true);
  const [showShopName, setShowShopName] = useState(true);

  const getCopies = (id) => itemCopies[id] ?? defaultCopies;

  const setCopiesFor = (id, value) => {
    const clamped = Math.max(1, Math.min(20, value));
    setItemCopies((prev) => ({ ...prev, [id]: clamped }));
  };

  // Inertia reloads props after the generate request redirects back —
  // keep local state in sync so newly-assigned barcodes show up.
  useEffect(() => {
    setVariants(pageVariants ?? []);
  }, [pageVariants]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return variants.filter((v) => {
      if (statusFilter === "missing" && v.barcode) return false;
      if (statusFilter === "has" && !v.barcode) return false;
      if (q && !(v.part.toLowerCase().includes(q) || v.sku.toLowerCase().includes(q) || (v.brand ?? "").toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [variants, search, statusFilter]);

  const missingCount = variants.filter((v) => !v.barcode).length;
  const selectedList = variants.filter((v) => selected.has(v.id));
  const selectedMissingCount = selectedList.filter((v) => !v.barcode).length;

  const toggleOne = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAllFiltered = () => {
    const allSelected = filtered.every((v) => selected.has(v.id));
    setSelected((prev) => {
      const next = new Set(prev);
      filtered.forEach((v) => (allSelected ? next.delete(v.id) : next.add(v.id)));
      return next;
    });
  };

  const generateForSelected = () => {
    const variantIds = selectedList.filter((v) => !v.barcode).map((v) => v.id);
    if (variantIds.length === 0) return;

    setIsGenerating(true);
    router.post(
      route("inventory.barcode-generation.generate"),
      { variant_ids: variantIds },
      {
        preserveScroll: true,
        onFinish: () => setIsGenerating(false),
      }
    );
  };

  const printLabels = () => window.print();

  const previewLabels = selectedList.length > 0 ? selectedList : filtered.slice(0, 4);
  const totalLabelCount = selectedList.length > 0
    ? selectedList.reduce((sum, v) => sum + getCopies(v.id), 0)
    : previewLabels.length;
  const size = LABEL_SIZES[labelSize];

  return (
    <div className="bcg-root">
      <style>{`
        .bcg-root {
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
          --green: #5dcaa5;
          font-family: 'Inter', sans-serif;
          background: var(--bg);
          color: var(--text);
          min-height: 100vh;
          box-sizing: border-box;
          padding: 28px 32px 60px;
        }
        .bcg-root * { box-sizing: border-box; }

        .bcg-header { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }
        .bcg-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .bcg-title { font-family: 'Oswald', sans-serif; font-weight: 600; font-size: 24px; text-transform: uppercase; letter-spacing: 0.02em; }
        .bcg-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }
        .bcg-subtitle b { color: var(--amber); }

        .bcg-btn-primary {
          display: inline-flex; align-items: center; gap: 7px; background: var(--amber); color: #201803; border: none;
          font-weight: 600; font-size: 12.5px; padding: 0 16px; height: 40px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .bcg-btn-primary:hover:not(:disabled) { filter: brightness(1.06); }
        .bcg-btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
        .bcg-btn-secondary {
          display: inline-flex; align-items: center; gap: 7px; background: var(--surface-raised); color: var(--text); border: 1px solid var(--border);
          font-weight: 600; font-size: 12.5px; padding: 0 16px; height: 40px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .bcg-btn-secondary:hover:not(:disabled) { border-color: var(--amber-dim); }
        .bcg-btn-secondary:disabled { opacity: 0.4; cursor: not-allowed; }
        .bcg-header-actions { display: flex; gap: 10px; }
        .bcg-spin { animation: bcg-spin 0.8s linear infinite; }
        @keyframes bcg-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        .bcg-layout { display: grid; grid-template-columns: 1fr 1.15fr; gap: 20px; align-items: start; }
        @media (max-width: 1100px) { .bcg-layout { grid-template-columns: 1fr; } }

        /* --- left: selection panel --- */
        .bcg-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; }
        .bcg-panel-head { padding: 14px 16px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
        .bcg-search { display: flex; align-items: center; gap: 8px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 0 10px; height: 36px; }
        .bcg-search svg { color: var(--text-muted); flex-shrink: 0; }
        .bcg-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 13px; font-family: 'Inter', sans-serif; }
        .bcg-filter-row { display: flex; gap: 6px; }
        .bcg-filter-chip {
          font-size: 11.5px; padding: 0 11px; height: 30px; border-radius: 6px; border: 1px solid var(--border);
          background: transparent; color: var(--text-muted); cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .bcg-filter-chip.is-active { color: var(--text); border-color: var(--amber-dim); background: var(--surface-raised); }

        .bcg-list-toolbar { display: flex; align-items: center; justify-content: space-between; padding: 8px 16px; border-bottom: 1px solid var(--border); font-size: 11.5px; color: var(--text-muted); }
        .bcg-select-all { display: flex; align-items: center; gap: 7px; cursor: pointer; }
        .bcg-select-all input { accent-color: var(--amber); }

        .bcg-list { max-height: 520px; overflow-y: auto; }
        .bcg-row {
          display: flex; align-items: center; gap: 12px; padding: 11px 16px; border-bottom: 1px solid var(--border); cursor: pointer;
        }
        .bcg-row:last-child { border-bottom: none; }
        .bcg-row:hover { background: rgba(255,255,255,0.02); }
        .bcg-row.is-selected { background: rgba(226,163,54,0.06); }
        .bcg-row input[type="checkbox"] { accent-color: var(--amber); flex-shrink: 0; }
        .bcg-row-main { flex: 1; min-width: 0; }
        .bcg-row-name { font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .bcg-row-meta { font-size: 11px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; margin-top: 2px; }
        .bcg-row-brand { font-size: 11px; color: var(--text-muted); flex-shrink: 0; white-space: nowrap; }
        .bcg-row-stepper {
          display: flex; align-items: center; gap: 5px; flex-shrink: 0; background: var(--surface-sunken);
          border: 1px solid var(--border); border-radius: 6px; padding: 2px;
        }
        .bcg-row-stepper button {
          width: 18px; height: 18px; border-radius: 4px; border: none; background: transparent; color: var(--text);
          cursor: pointer; font-size: 12px; line-height: 1; display: flex; align-items: center; justify-content: center;
        }
        .bcg-row-stepper button:hover { background: var(--surface-raised); }
        .bcg-row-stepper span { min-width: 22px; text-align: center; font-family: 'JetBrains Mono', monospace; font-size: 10.5px; color: var(--text-muted); }

        .bcg-status { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 600; padding: 3px 8px; border-radius: 20px; flex-shrink: 0; }
        .bcg-status.has { background: rgba(93,202,165,0.14); color: var(--green); }
        .bcg-status.missing { background: rgba(196,85,44,0.14); color: var(--rust); }

        .bcg-empty { padding: 40px 16px; text-align: center; color: var(--text-muted); font-size: 12.5px; }

        /* --- right: preview panel --- */
        .bcg-preview-controls {
          background: var(--surface); border: 1px solid var(--border); border-radius: 10px;
          padding: 14px 16px; margin-bottom: 14px; display: flex; gap: 18px; flex-wrap: wrap; align-items: flex-end;
        }
        .bcg-control-group { display: flex; flex-direction: column; gap: 6px; }
        .bcg-control-label { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); font-weight: 600; }
        .bcg-size-toggle { display: inline-flex; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 8px; padding: 3px; gap: 3px; }
        .bcg-size-btn { background: transparent; border: none; color: var(--text-muted); font-size: 11.5px; font-weight: 500; padding: 7px 11px; border-radius: 6px; cursor: pointer; font-family: 'Inter', sans-serif; white-space: nowrap; }
        .bcg-size-btn.is-active { background: var(--amber); color: #201803; }
        .bcg-stepper { display: flex; align-items: center; gap: 8px; }
        .bcg-stepper button { width: 28px; height: 28px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface-sunken); color: var(--text); cursor: pointer; font-size: 14px; }
        .bcg-stepper span { min-width: 20px; text-align: center; font-family: 'JetBrains Mono', monospace; font-size: 13px; }
        .bcg-toggle-row { display: flex; gap: 16px; }
        .bcg-checkbox { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); cursor: pointer; }
        .bcg-checkbox input { accent-color: var(--amber); }

        .bcg-sheet-wrap { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 18px; }
        .bcg-sheet-label-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
        .bcg-sheet-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); font-weight: 600; }
        .bcg-sheet {
          background: var(--surface-sunken); border: 1px dashed var(--border); border-radius: 8px; padding: 16px;
          display: flex; flex-wrap: wrap; gap: 12px; justify-content: flex-start;
        }
        .bcg-label {
          background: #f4f1ea; border-radius: 4px; padding: 8px 9px; display: flex; flex-direction: column;
          justify-content: space-between; gap: 5px; box-shadow: 0 2px 6px rgba(0,0,0,0.25);
        }
        .bcg-label-shop { font-family: 'JetBrains Mono', monospace; font-size: 8px; letter-spacing: 0.05em; color: #6b552a; text-transform: uppercase; }
        .bcg-label-name { font-family: 'Inter', sans-serif; font-size: 10.5px; font-weight: 700; color: #17191b; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
        .bcg-barcode-svg { width: 100%; display: block; }
        .bcg-label-code { font-family: 'JetBrains Mono', monospace; font-size: 8.5px; color: #17191b; text-align: center; letter-spacing: 0.03em; }
        .bcg-label-bottom-row { display: flex; justify-content: space-between; align-items: baseline; }
        .bcg-label-sku { font-family: 'JetBrains Mono', monospace; font-size: 7.5px; color: #6b6455; }
        .bcg-label-price { font-family: 'Inter', sans-serif; font-size: 11px; font-weight: 700; color: #c4552c; }

        .bcg-sheet-empty { padding: 30px; text-align: center; color: var(--text-muted); font-size: 12.5px; width: 100%; }

        /* --- print: show only the label sheet, nothing else on the page --- */
        @media print {
          @page { margin: 8mm; }
          body * { visibility: hidden; }
          #bcg-print-area, #bcg-print-area * { visibility: visible; }
          #bcg-print-area {
            position: absolute; top: 0; left: 0; width: 100%;
            background: #fff; border: none; padding: 0; margin: 0;
            display: flex; flex-wrap: wrap; gap: 8mm;
          }
          .bcg-label { box-shadow: none; border: 1px solid #ccc; }
        }

        .bcg-explainer {
          display: flex; align-items: flex-start; gap: 9px; background: rgba(226,163,54,0.08); border: 1px solid rgba(226,163,54,0.22);
          color: var(--text-muted); border-radius: 8px; padding: 10px 13px; font-size: 12px; line-height: 1.5; margin-top: 14px;
        }
        .bcg-explainer svg { flex-shrink: 0; margin-top: 1px; color: var(--amber); }
        .bcg-explainer b { color: var(--text); }
      `}</style>

      <div className="bcg-header">
        <Head title="barcode-generation"/>
        <div>
          <div className="bcg-eyebrow">INVENTORY · LABELS</div>
          <div className="bcg-title">Barcode generation</div>
          <div className="bcg-subtitle">
            {variants.length} variants · <b>{missingCount} missing barcodes</b>
          </div>
        </div>
        <div className="bcg-header-actions">
          <button
            type="button"
            className="bcg-btn-secondary"
            onClick={generateForSelected}
            disabled={selectedMissingCount === 0 || isGenerating}
          >
            <RefreshCw size={14} className={isGenerating ? "bcg-spin" : ""} />
            {isGenerating
              ? "Generating…"
              : `Generate for selected ${selectedMissingCount > 0 ? `(${selectedMissingCount})` : ""}`}
          </button>
          <button
            type="button"
            className="bcg-btn-primary"
            onClick={printLabels}
            disabled={previewLabels.length === 0}
          >
            <Printer size={14} />
            Print labels
          </button>
        </div>
      </div>

      <div className="bcg-layout">
        {/* ---------------- LEFT: selection list ---------------- */}
        <div className="bcg-panel">
          <div className="bcg-panel-head">
            <div className="bcg-search">
              <Search size={14} />
              <input placeholder="Search part, SKU, or brand…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="bcg-filter-row">
              {[
                { key: "all", label: "All" },
                { key: "missing", label: "Missing" },
                { key: "has", label: "Assigned" },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`bcg-filter-chip${statusFilter === f.key ? " is-active" : ""}`}
                  onClick={() => setStatusFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bcg-list-toolbar">
            <label className="bcg-select-all">
              <input
                type="checkbox"
                checked={filtered.length > 0 && filtered.every((v) => selected.has(v.id))}
                onChange={toggleAllFiltered}
              />
              Select all ({filtered.length})
            </label>
            <span>{selected.size} selected</span>
          </div>

          <div className="bcg-list">
            {filtered.length === 0 ? (
              <div className="bcg-empty">No variants match your filters.</div>
            ) : (
              filtered.map((v) => (
                <div
                  key={v.id}
                  className={`bcg-row${selected.has(v.id) ? " is-selected" : ""}`}
                  onClick={() => toggleOne(v.id)}
                >
                  <input type="checkbox" checked={selected.has(v.id)} onChange={() => toggleOne(v.id)} onClick={(e) => e.stopPropagation()} />
                  <div className="bcg-row-main">
                    <div className="bcg-row-name">{v.part}</div>
                    <div className="bcg-row-meta">{v.sku} {v.barcode ? `· ${v.barcode}` : ""}</div>
                  </div>
                  <span className="bcg-row-brand">{v.brand}</span>
                  {selected.has(v.id) && (
                    <div className="bcg-row-stepper" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => setCopiesFor(v.id, getCopies(v.id) - 1)}
                        aria-label={`Fewer copies of ${v.sku}`}
                      >
                        −
                      </button>
                      <span>{getCopies(v.id)}×</span>
                      <button
                        type="button"
                        onClick={() => setCopiesFor(v.id, getCopies(v.id) + 1)}
                        aria-label={`More copies of ${v.sku}`}
                      >
                        +
                      </button>
                    </div>
                  )}
                  <StatusPill hasBarcode={Boolean(v.barcode)} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* ---------------- RIGHT: label preview ---------------- */}
        <div>
          <div className="bcg-preview-controls">
            <div className="bcg-control-group">
              <span className="bcg-control-label">Label size</span>
              <div className="bcg-size-toggle">
                {Object.entries(LABEL_SIZES).map(([key, s]) => (
                  <button
                    key={key}
                    type="button"
                    className={`bcg-size-btn${labelSize === key ? " is-active" : ""}`}
                    onClick={() => setLabelSize(key)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bcg-control-group">
              <span className="bcg-control-label">Copies per item</span>
              <div className="bcg-stepper">
                <button type="button" onClick={() => setDefaultCopies((c) => Math.max(1, c - 1))}>−</button>
                <span>{defaultCopies}</span>
                <button type="button" onClick={() => setDefaultCopies((c) => Math.min(20, c + 1))}>+</button>
              </div>
            </div>

            <div className="bcg-control-group">
              <span className="bcg-control-label">Show on label</span>
              <div className="bcg-toggle-row">
                <label className="bcg-checkbox">
                  <input type="checkbox" checked={showPrice} onChange={(e) => setShowPrice(e.target.checked)} />
                  Price
                </label>
                <label className="bcg-checkbox">
                  <input type="checkbox" checked={showShopName} onChange={(e) => setShowShopName(e.target.checked)} />
                  Shop name
                </label>
              </div>
            </div>
          </div>

          <div className="bcg-sheet-wrap">
            <div className="bcg-sheet-label-row">
              <span className="bcg-sheet-title">
                {selectedList.length > 0
                  ? `Preview · ${selectedList.length} item${selectedList.length === 1 ? "" : "s"} · ${totalLabelCount} label${totalLabelCount === 1 ? "" : "s"} total`
                  : "Preview · select variants on the left, or previewing first 4 results"}
              </span>
              <Tag size={14} color="#8f979b" />
            </div>

            <div className="bcg-sheet" id="bcg-print-area">
              {previewLabels.length === 0 ? (
                <div className="bcg-sheet-empty">No variants to preview yet.</div>
              ) : (
                previewLabels.flatMap((v) =>
                  Array.from({ length: selectedList.length > 0 ? getCopies(v.id) : 1 }).map((_, i) => (
                    <div
                      key={`${v.id}-${i}`}
                      className="bcg-label"
                      style={{ width: size.w, height: size.h }}
                    >
                      {showShopName && <div className="bcg-label-shop">Moto Parts PH</div>}
                      <div className="bcg-label-name">{v.part}</div>
                      <BarcodeSvg code={v.barcode || "PENDING000000"} height={labelSize === "small" ? 22 : labelSize === "large" ? 40 : 30} />
                      <div className="bcg-label-code">{v.barcode || "— not assigned —"}</div>
                      <div className="bcg-label-bottom-row">
                        <span className="bcg-label-sku">{v.sku}</span>
                        {showPrice && <span className="bcg-label-price">₱{v.price.toLocaleString()}</span>}
                      </div>
                    </div>
                  ))
                )
              )}
            </div>
          </div>

          <div className="bcg-explainer">
            <AlertCircle size={14} />
            <span>
              Variants without a barcode print with a placeholder pattern and <b>"— not assigned —"</b> instead of a
              code — run <b>Generate for selected</b> first so what prints is what actually scans at checkout.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

BarcodeGeneration.layout = (page) => <AdminLayout children={page} />;