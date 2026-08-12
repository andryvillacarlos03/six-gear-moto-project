import React, { useEffect, useMemo, useRef, useState } from "react";
import { useForm, usePage, router, Head } from "@inertiajs/react";
import {
  Search,
  Plus,
  Check,
  ChevronDown,
  ChevronRight,
  X,
  MoreVertical,
  ImagePlus,
  Layers,
  Tag,
  Trash2,
  Pencil,
  Archive,
  Power,
  Minus,
  AlertTriangle,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";
import vehicleData from "@/tools/vehicle-makes-models.json";
import { flashModal } from "@/tools/tools";

// ---------------------------------------------------------------------
// Live version — parts, categories, brands, and suppliers all come from
// InventoryManagementController@masterfile_index via
// InventoryManagementServices::parts_master_file(). The "Add part" panel
// posts to inventory.master-file.store, which is validated by
// StorePartRequest and persisted by InventoryManagementServices::store_part().
//
// Brand, supplier, cost price, opening quantity, and reorder point are all
// required now (data-integrity: no part/variant should exist without a
// known source or a real starting stock count) — see StorePartRequest /
// UpdatePartRequest.
//
// Vehicle make/model data is a static reference list so staff pick from
// known values instead of retyping them. Save the JSON next to this file
// (e.g. resources/js/data/vehicle-makes-models.json) and adjust the import
// path below if your project structure differs.
// ---------------------------------------------------------------------

const STATUS_OPTIONS = ["All statuses", "Active", "Low stock", "Out of stock", "Inactive"];
const CUSTOM_MAKE = "__custom__";
const ALL_MODELS = "All models";

let localKeySeed = 0;
function localKey() {
  localKeySeed += 1;
  return `local-${localKeySeed}`;
}

function emptyVariant() {
  return {
    _key: localKey(),
    attribute_label: "",
    sku: "",
    barcode: "",
    cost_price: "",
    selling_price: "",
    quantity: "",
    reorder_point: "",
  };
}

function emptyCompatibility() {
  return { _key: localKey(), vehicle_make: "", vehicle_model: "", year_range: "" };
}

function variantToFormRow(variant) {
  return {
    _key: localKey(),
    id: variant.id,
    attribute_label: variant.label ?? "",
    sku: variant.sku ?? "",
    barcode: variant.barcode ?? "",
    cost_price: variant.cost_price ?? "",
    selling_price: variant.price ?? "",
    quantity: variant.stock ?? "",
    reorder_point: variant.reorder_point ?? "",
  };
}

function compatibilityToFormRow(compatibility) {
  return {
    _key: localKey(),
    vehicle_make: compatibility.vehicle_make ?? "",
    vehicle_model: compatibility.vehicle_model ?? "",
    year_range: compatibility.year_range ?? "",
  };
}

function partStatus(part) {
  if (part.is_active === false) return "Inactive";
  const totalStock = part.variants.reduce((sum, v) => sum + (v.stock ?? 0), 0);
  if (totalStock === 0) return "Out of stock";
  if (part.variants.some((v) => v.is_low)) return "Low stock";
  return "Active";
}

function statusStyle(status) {
  switch (status) {
    case "Out of stock":
      return { bg: "rgba(196,85,44,0.18)", fg: "#e08a63" };
    case "Low stock":
      return { bg: "rgba(226,163,54,0.18)", fg: "#e2a336" };
    case "Inactive":
      return { bg: "rgba(143,151,155,0.16)", fg: "#8f979b" };
    default:
      return { bg: "rgba(93,202,165,0.16)", fg: "#5dcaa5" };
  }
}

// Keeps user input to digits only and auto-inserts the dash once the
// start year is typed, so the field always shapes toward "YYYY-YYYY".
function formatYearRange(raw) {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)}-${digits.slice(4)}`;
}

// Vehicle make/model helpers ------------------------------------------------

const VEHICLE_MAKES = (vehicleData?.makes ?? []).map((m) => m.name);

function getModelsForMake(makeName) {
  const entry = (vehicleData?.makes ?? []).find((m) => m.name === makeName);
  return entry ? entry.models : [];
}

// Small reusable dropdown with a built-in search field, so long lists
// (categories, brands, suppliers, vehicle makes/models, etc.) never force
// blind scrolling — .pmf-ssel-list is capped at 220px with overflow-y:
// auto, so search + scroll both work out of the box.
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
    <div className={`pmf-ssel${disabled ? " is-disabled" : ""}`} ref={containerRef}>
      <button
        type="button"
        className="pmf-ssel-trigger"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={selected ? "" : "pmf-ssel-placeholder"}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown size={14} />
      </button>
      {open && !disabled && (
        <div className="pmf-ssel-dropdown">
          <div className="pmf-ssel-search">
            <Search size={13} />
            <input
              autoFocus
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="pmf-ssel-list">
            {filtered.length === 0 ? (
              <div className="pmf-ssel-empty">No matches</div>
            ) : (
              filtered.map((opt) => (
                <button
                  type="button"
                  key={opt.value || "__empty"}
                  className={`pmf-ssel-option${opt.value === value ? " is-selected" : ""}`}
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

export default function PartsMasterfile({ parts = [], categories = [], brands = [], suppliers = [] }) {
  const { flash } = usePage().props;

  const categoryOptions = useMemo(() => ["All categories", ...categories.map((c) => c.name)], [categories]);
  const brandOptions = useMemo(() => ["All brands", ...brands.map((b) => b.name)], [brands]);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(categoryOptions[0]);
  const [brand, setBrand] = useState(brandOptions[0]);
  const [status, setStatus] = useState(STATUS_OPTIONS[0]);
  const [expanded, setExpanded] = useState(() => new Set());
  const [panelOpen, setPanelOpen] = useState(false);
  const [editingPartId, setEditingPartId] = useState(null);
  const [openMenuFor, setOpenMenuFor] = useState(null);

  // Typed quantity adjustments per variant — lets staff enter an exact
  // amount to add/remove instead of clicking the +/- buttons repeatedly.
  const [stockInputs, setStockInputs] = useState({});

  const { data, setData, post, patch, processing, errors, reset, clearErrors } = useForm({
    name: "",
    base_sku: "",
    category_id: "",
    brand_id: "",
    supplier_id: "",
    unit_of_measure: "piece",
    description: "",
    variants: [emptyVariant()],
    compatibilities: [],
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parts.filter((p) => {
      const matchesQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.baseSku.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q));
      const matchesCategory = category === categoryOptions[0] || p.category === category;
      const matchesBrand = brand === brandOptions[0] || p.brand === brand;
      const matchesStatus = status === STATUS_OPTIONS[0] || partStatus(p) === status;
      return matchesQ && matchesCategory && matchesBrand && matchesStatus;
    });
  }, [parts, query, category, brand, status, categoryOptions, brandOptions]);

  const toggleExpanded = (id) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const openAddPanel = () => {
    clearErrors();
    reset();
    setEditingPartId(null);
    setData((prev) => ({ ...prev, variants: [emptyVariant()], compatibilities: [] }));
    setPanelOpen(true);
  };

  const openEditPanel = (part) => {
    clearErrors();
    setOpenMenuFor(null);
    setEditingPartId(part.id);
    setData({
      name: part.name ?? "",
      base_sku: part.baseSku ?? "",
      category_id: part.category_id ?? "",
      brand_id: part.brand_id ?? "",
      supplier_id: part.supplier_id ?? "",
      unit_of_measure: part.unit ?? "piece",
      description: part.description ?? "",
      variants: part.variants.length ? part.variants.map(variantToFormRow) : [emptyVariant()],
      compatibilities: part.compatibilities.map(compatibilityToFormRow),
    });
    setPanelOpen(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setEditingPartId(null);
  };

  const toggleActive = (part) => {
    setOpenMenuFor(null);
    const activating = part.is_active === false;
    flashModal.confirmAction({
      identifier: part.id,
      routeName: "inventory.master-file.status",
      method: "patch",
      data: { is_active: activating },
      title: activating ? "Activate part?" : "Deactivate part?",
      description: activating
        ? `"${part.name}" will become visible and orderable again.`
        : `"${part.name}" will be hidden from active listings until reactivated.`,
      confirmIcon: <Power size={20} />,
      confirmText: activating ? "Activate" : "Deactivate",
    });
  };

  const archivePart = (part) => {
    setOpenMenuFor(null);
    flashModal.confirmDelete({
      identifier: part.id,
      routeName: "inventory.master-file.destroy",
      title: "Archive part?",
      description: `"${part.name}" will be archived. It can be restored later from deleted records.`,
      confirmIcon: <Archive size={20} />,
      errorIcon: <X size={20} />,
      confirmText: "Archive",
    });
  };

  const quickAdjustStock = (variantId, delta) => {
    router.post(
      route("inventory.master-file.adjust-stock", variantId),
      { quantity_change: delta, reason: "manual_count" },
      {
        preserveScroll: true,
        preserveState: true,
        onSuccess: () => flashModal.toast(delta > 0 ? "Stock added" : "Stock removed"),
        onError: () => flashModal.toast("Couldn't update stock", "error"),
      }
    );
  };

  const handleStockInputChange = (variantId, value) => {
    setStockInputs((prev) => ({ ...prev, [variantId]: value }));
  };

  const isStockInputInvalid = (variantId, currentStock) => {
    const raw = stockInputs[variantId];
    if (!raw) return true;
    const delta = parseInt(raw, 10);
    if (isNaN(delta) || delta === 0) return true;
    return currentStock + delta < 0;
  };

  const applyStockInput = (variantId, currentStock) => {
    if (isStockInputInvalid(variantId, currentStock)) return;
    const delta = parseInt(stockInputs[variantId], 10);
    quickAdjustStock(variantId, delta);
    setStockInputs((prev) => ({ ...prev, [variantId]: "" }));
  };

  const updateVariant = (key, field, value) => {
    setData(
      "variants",
      data.variants.map((v) => (v._key === key ? { ...v, [field]: value } : v))
    );
  };

  const addVariantRow = () => {
    setData("variants", [...data.variants, emptyVariant()]);
  };

  const removeVariantRow = (key) => {
    if (data.variants.length <= 1) return;
    setData("variants", data.variants.filter((v) => v._key !== key));
  };

  const updateCompatibility = (key, field, value) => {
    setData(
      "compatibilities",
      data.compatibilities.map((c) => (c._key === key ? { ...c, [field]: value } : c))
    );
  };

  // Changing the make invalidates whatever model was picked before, so both
  // fields update together in one atomic write.
  const updateCompatibilityMake = (key, makeValue) => {
    setData(
      "compatibilities",
      data.compatibilities.map((c) =>
        c._key === key ? { ...c, vehicle_make: makeValue, vehicle_model: "" } : c
      )
    );
  };

  const addCompatibilityRow = () => {
    setData("compatibilities", [...data.compatibilities, emptyCompatibility()]);
  };

  const removeCompatibilityRow = (key) => {
    setData("compatibilities", data.compatibilities.filter((c) => c._key !== key));
  };

  const handleSave = (e) => {
    e.preventDefault();
    const isEdit = !!editingPartId;

    const onSuccess = () => {
      flashModal.toast(isEdit ? "Part updated" : "Part added");
      reset();
      setPanelOpen(false);
      setEditingPartId(null);
    };

    const onError = (formErrors) => {
      const messages = Object.values(formErrors);
      flashModal.alert({
        title: "Couldn't save part",
        message:
          messages.length === 1
            ? messages[0]
            : `<ul style="text-align:left; margin:0; padding-left:18px; line-height:1.7;">${messages
                .map((m) => `<li>${m}</li>`)
                .join("")}</ul>`,
        iconComponent: <AlertTriangle size={20} />,
      });
    };

    if (isEdit) {
      patch(route("inventory.master-file.update", editingPartId), { preserveScroll: true, onSuccess, onError });
    } else {
      post(route("inventory.master-file.store"), { preserveScroll: true, onSuccess, onError });
    }
  };

  return (
    <div className="pmf-root">
      <Head title="Master File"/>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

        .pmf-root {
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
          background: var(--bg);
          color: var(--text);
          min-height: 100vh;
          box-sizing: border-box;
          padding: 28px 32px;
          position: relative;
        }
        .pmf-root * { box-sizing: border-box; }

        .pmf-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          margin-bottom: 22px;
          gap: 16px;
          flex-wrap: wrap;
        }
        .pmf-eyebrow {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.06em;
          color: var(--amber);
          margin-bottom: 6px;
        }
        .pmf-title {
          font-family: 'Oswald', sans-serif;
          font-weight: 600;
          font-size: 24px;
          text-transform: uppercase;
          letter-spacing: 0.02em;
        }
        .pmf-subtitle {
          font-size: 13px;
          color: var(--text-muted);
          margin-top: 4px;
        }

        .pmf-flash {
          margin-bottom: 16px;
          padding: 10px 14px;
          border-radius: 6px;
          background: rgba(93,202,165,0.14);
          color: #5dcaa5;
          font-size: 13px;
          border: 1px solid rgba(93,202,165,0.3);
        }

        .pmf-add-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--amber);
          color: #201803;
          border: none;
          padding: 10px 16px;
          border-radius: 6px;
          font-family: 'Inter', sans-serif;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
          flex-shrink: 0;
        }
        .pmf-add-btn:hover { filter: brightness(1.08); }

        .pmf-toolbar {
          display: flex;
          gap: 10px;
          margin-bottom: 18px;
          flex-wrap: wrap;
        }
        .pmf-search {
          flex: 1;
          min-width: 220px;
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 0 12px;
        }
        .pmf-search input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          color: var(--text);
          font-size: 13px;
          padding: 10px 0;
          font-family: 'Inter', sans-serif;
        }
        .pmf-search input::placeholder { color: var(--text-muted); }

        .pmf-select {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text);
          font-size: 13px;
          padding: 0 10px;
          height: 38px;
          font-family: 'Inter', sans-serif;
          min-width: 130px;
        }

        /* Searchable select (category / brand / supplier / vehicle make, etc.) */
        .pmf-ssel {
          position: relative;
          min-width: 170px;
        }
        .pmf-ssel.is-disabled { opacity: 0.5; }
        .pmf-ssel-trigger {
          width: 100%;
          height: 38px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text);
          font-size: 13px;
          padding: 0 10px;
          font-family: 'Inter', sans-serif;
          cursor: pointer;
        }
        .pmf-ssel-trigger:disabled { cursor: not-allowed; }
        .pmf-ssel-trigger:hover:not(:disabled) { border-color: var(--amber-dim); }
        .pmf-ssel-placeholder { color: var(--text-muted); }
        .pmf-ssel-dropdown {
          position: absolute;
          top: calc(100% + 4px);
          left: 0;
          width: 100%;
          min-width: 220px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
          z-index: 40;
          box-shadow: 0 10px 24px rgba(0,0,0,0.4);
          overflow: hidden;
        }
        .pmf-ssel-search {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 9px 10px;
          border-bottom: 1px solid var(--border);
          color: var(--text-muted);
        }
        .pmf-ssel-search input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          color: var(--text);
          font-size: 12.5px;
          font-family: 'Inter', sans-serif;
        }
        .pmf-ssel-search input::placeholder { color: var(--text-muted); }
        .pmf-ssel-list {
          max-height: 220px;
          overflow-y: auto;
          padding: 4px;
        }
        .pmf-ssel-option {
          width: 100%;
          text-align: left;
          background: transparent;
          border: none;
          color: var(--text);
          font-size: 13px;
          padding: 8px 9px;
          border-radius: 5px;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
        }
        .pmf-ssel-option:hover { background: var(--surface); }
        .pmf-ssel-option.is-selected { color: var(--amber); font-weight: 600; }
        .pmf-ssel-empty {
          padding: 14px 10px;
          text-align: center;
          color: var(--text-muted);
          font-size: 12.5px;
        }

        .pmf-table-wrap {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          overflow: hidden;
        }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        thead tr { border-bottom: 1px solid var(--border); }
        th {
          text-align: left;
          padding: 11px 14px;
          color: var(--text-muted);
          font-weight: 500;
          font-size: 11.5px;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        th.num, td.num { text-align: right; }

        .pmf-part-row {
          border-bottom: 1px solid var(--border);
          cursor: pointer;
        }
        .pmf-part-row:hover { background: var(--surface-raised); }
        .pmf-part-row td { padding: 12px 14px; vertical-align: middle; }

        .pmf-name-cell { display: flex; align-items: center; gap: 8px; }
        .pmf-chevron { color: var(--text-muted); flex-shrink: 0; }
        .pmf-part-name { font-weight: 500; }
        .pmf-part-sub { font-size: 11.5px; color: var(--text-muted); margin-top: 2px; }

        .pmf-badge {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          padding: 3px 8px;
          border-radius: 10px;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .pmf-variant-row td {
          padding: 9px 14px 9px 42px;
          border-bottom: 1px solid var(--border);
          background: rgba(0,0,0,0.15);
          color: var(--text-muted);
          font-size: 12.5px;
        }
        .pmf-variant-row .pmf-vlabel { color: var(--text); }

        .pmf-dots { color: var(--text-muted); cursor: pointer; }
        .pmf-dots:hover { color: var(--text); }

        .pmf-menu {
          position: absolute;
          right: 8px;
          top: 28px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
          min-width: 150px;
          z-index: 20;
          overflow: hidden;
          box-shadow: 0 8px 20px rgba(0,0,0,0.35);
        }
        .pmf-menu-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 8px;
          background: transparent;
          border: none;
          color: var(--text);
          font-size: 12.5px;
          padding: 9px 12px;
          cursor: pointer;
          text-align: left;
          font-family: 'Inter', sans-serif;
        }
        .pmf-menu-item:hover { background: var(--surface); }
        .pmf-menu-item-danger { color: var(--rust); }

        /* Stock adjuster — quick +/- taps for single units, plus a typed
           quantity for bulk changes so staff aren't stuck clicking. */
        .pmf-stock-adjust {
          display: inline-flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 6px;
        }
        .pmf-stock-quick {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .pmf-stock-btn {
          width: 20px;
          height: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--text-muted);
          cursor: pointer;
        }
        .pmf-stock-btn:hover:not(:disabled) { color: var(--amber); border-color: var(--amber-dim); }
        .pmf-stock-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .pmf-stock-value { min-width: 78px; text-align: center; }
        .pmf-stock-input-group {
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .pmf-stock-input {
          width: 70px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--text);
          font-size: 11.5px;
          padding: 5px 7px;
          font-family: 'JetBrains Mono', monospace;
        }
        .pmf-stock-input:focus { outline: none; border-color: var(--amber-dim); }
        .pmf-stock-input::placeholder { color: var(--text-muted); }
        .pmf-stock-apply {
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--amber);
          color: #201803;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }
        .pmf-stock-apply:disabled { opacity: 0.35; cursor: not-allowed; background: var(--surface-raised); color: var(--text-muted); }

        .pmf-empty {
          padding: 48px 20px;
          text-align: center;
          color: var(--text-muted);
          font-size: 13px;
        }

        /* Slide-over panel */
        .pmf-overlay {
          position: fixed;
          inset: 0;
          background: rgba(10,11,12,0.55);
          display: ${panelOpen ? "block" : "none"};
          z-index: 50;
        }
        .pmf-panel {
          position: fixed;
          top: 0;
          right: 0;
          height: 100vh;
          width: 420px;
          max-width: 92vw;
          background: var(--bg);
          border-left: 1px solid var(--border);
          transform: translateX(${panelOpen ? "0" : "100%"});
          transition: transform 0.2s ease;
          z-index: 60;
          display: flex;
          flex-direction: column;
        }
        .pmf-panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 20px;
          border-bottom: 1px solid var(--border);
        }
        .pmf-panel-title {
          font-family: 'Oswald', sans-serif;
          font-weight: 600;
          font-size: 15px;
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }
        .pmf-panel-close {
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 6px;
          width: 30px;
          height: 30px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
          cursor: pointer;
        }
        .pmf-panel-body {
          flex: 1;
          overflow-y: auto;
          padding: 18px 20px;
        }
        .pmf-section-label {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          letter-spacing: 0.05em;
          color: var(--amber);
          text-transform: uppercase;
          margin: 18px 0 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .pmf-section-label:first-child { margin-top: 0; }
        .pmf-section-hint {
          font-family: 'Inter', sans-serif;
          text-transform: none;
          letter-spacing: 0;
          color: var(--rust);
          font-size: 10.5px;
        }
        .pmf-field { margin-bottom: 12px; }
        .pmf-field label {
          display: block;
          font-size: 12px;
          color: var(--text-muted);
          margin-bottom: 5px;
        }
        .pmf-field label .pmf-required {
          color: var(--rust);
          margin-left: 2px;
        }
        .pmf-field input, .pmf-field select, .pmf-field textarea {
          width: 100%;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text);
          font-size: 13px;
          padding: 9px 10px;
          font-family: 'Inter', sans-serif;
        }
        .pmf-field select:disabled { opacity: 0.5; cursor: not-allowed; }
        .pmf-field-row { display: flex; gap: 10px; }
        .pmf-field-row .pmf-field { flex: 1; }
        .pmf-error {
          color: var(--rust);
          font-size: 11px;
          margin-top: 4px;
        }
        .pmf-inline-link {
          background: transparent;
          border: none;
          color: var(--text-muted);
          font-size: 11px;
          padding: 4px 0 0;
          cursor: pointer;
          text-decoration: underline;
          font-family: 'Inter', sans-serif;
        }
        .pmf-inline-link:hover { color: var(--amber); }

        .pmf-dropzone {
          border: 1px dashed var(--border);
          border-radius: 8px;
          padding: 20px;
          text-align: center;
          color: var(--text-muted);
          font-size: 12px;
        }

        .pmf-variant-card {
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 8px;
        }
        .pmf-variant-card-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 8px;
        }
        .pmf-variant-card-label { font-size: 12px; color: var(--text-muted); }
        .pmf-variant-remove {
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          display: flex;
        }
        .pmf-variant-remove:hover { color: var(--rust); }
        .pmf-variant-price { font-family: 'JetBrains Mono', monospace; font-size: 12.5px; color: var(--amber); }

        .pmf-add-variant {
          width: 100%;
          border: 1px dashed var(--border);
          background: transparent;
          border-radius: 8px;
          padding: 9px;
          color: var(--text-muted);
          font-size: 12.5px;
          cursor: pointer;
        }
        .pmf-add-variant:hover { color: var(--amber); border-color: var(--amber-dim); }

        .pmf-panel-footer {
          border-top: 1px solid var(--border);
          padding: 14px 20px;
          display: flex;
          gap: 10px;
        }
        .pmf-btn-primary {
          flex: 1;
          background: var(--amber);
          color: #201803;
          border: none;
          border-radius: 6px;
          padding: 11px;
          font-weight: 600;
          font-size: 13px;
          cursor: pointer;
        }
        .pmf-btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .pmf-btn-secondary {
          flex: 1;
          background: transparent;
          color: var(--text-muted);
          border: 1px solid var(--border);
          border-radius: 6px;
          padding: 11px;
          font-size: 13px;
          cursor: pointer;
        }
      `}</style>

      <div className="pmf-header">
        <div>
          <div className="pmf-eyebrow">INVENTORY & CATALOG</div>
          <div className="pmf-title">Parts masterfile</div>
          <div className="pmf-subtitle">{filtered.length} of {parts.length} parts shown &middot; single-store</div>
        </div>
        <button className="pmf-add-btn" onClick={openAddPanel}>
          <Plus size={16} />
          Add part
        </button>
      </div>

      {flash?.success && <div className="pmf-flash">{flash.success}</div>}

      <div className="pmf-toolbar">
        <div className="pmf-search">
          <Search size={15} color="#8f979b" />
          <input
            placeholder="Search by name, SKU, or barcode"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <SearchableSelect
          value={category}
          onChange={setCategory}
          options={categoryOptions.map((c) => ({ value: c, label: c }))}
          placeholder="All categories"
          searchPlaceholder="Search categories…"
        />
        <SearchableSelect
          value={brand}
          onChange={setBrand}
          options={brandOptions.map((b) => ({ value: b, label: b }))}
          placeholder="All brands"
          searchPlaceholder="Search brands…"
        />
        <select className="pmf-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="pmf-table-wrap">
        {filtered.length === 0 ? (
          <div className="pmf-empty">No parts match your filters.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ width: 34 }}></th>
                <th>Part</th>
                <th>Brand</th>
                <th>Category</th>
                <th className="num">Variants</th>
                <th className="num">Total stock</th>
                <th>Status</th>
                <th style={{ width: 36 }}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((part) => {
                const isOpen = expanded.has(part.id);
                const st = partStatus(part);
                const sColors = statusStyle(st);
                const totalStock = part.variants.reduce((s, v) => s + (v.stock ?? 0), 0);
                return (
                  <React.Fragment key={part.id}>
                    <tr className="pmf-part-row" onClick={() => toggleExpanded(part.id)}>
                      <td>
                        {isOpen ? (
                          <ChevronDown size={15} className="pmf-chevron" />
                        ) : (
                          <ChevronRight size={15} className="pmf-chevron" />
                        )}
                      </td>
                      <td>
                        <div className="pmf-part-name">{part.name}</div>
                        <div className="pmf-part-sub">{part.baseSku} &middot; per {part.unit}</div>
                      </td>
                      <td>{part.brand ?? "—"}</td>
                      <td>{part.category ?? "—"}</td>
                      <td className="num">{part.variants.length}</td>
                      <td className="num">{totalStock}</td>
                      <td>
                        <span className="pmf-badge" style={{ background: sColors.bg, color: sColors.fg }}>
                          {st}
                        </span>
                      </td>
                      <td onClick={(e) => e.stopPropagation()} style={{ position: "relative" }}>
                        <MoreVertical
                          size={15}
                          className="pmf-dots"
                          onClick={() => setOpenMenuFor(openMenuFor === part.id ? null : part.id)}
                        />
                        {openMenuFor === part.id && (
                          <div className="pmf-menu" onMouseLeave={() => setOpenMenuFor(null)}>
                            <button className="pmf-menu-item" onClick={() => openEditPanel(part)}>
                              <Pencil size={13} /> Edit
                            </button>
                            <button className="pmf-menu-item" onClick={() => toggleActive(part)}>
                              <Power size={13} /> {part.is_active === false ? "Activate" : "Deactivate"}
                            </button>
                            <button className="pmf-menu-item pmf-menu-item-danger" onClick={() => archivePart(part)}>
                              <Archive size={13} /> Archive
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                    {isOpen &&
                      part.variants.map((v) => (
                        <tr className="pmf-variant-row" key={v.id}>
                          <td></td>
                          <td colSpan={2}>
                            <span className="pmf-vlabel">{v.label ?? "Standard"}</span> &middot; {v.sku}
                          </td>
                          <td colSpan={2}>{v.barcode ?? "—"}</td>
                          <td className="num">₱{Number(v.price).toLocaleString()}</td>
                          <td className="num">
                            <div className="pmf-stock-adjust" onClick={(e) => e.stopPropagation()}>
                              <div className="pmf-stock-quick">
                                <button
                                  className="pmf-stock-btn"
                                  onClick={() => quickAdjustStock(v.id, -1)}
                                  disabled={v.stock <= 0}
                                  title="Remove one unit"
                                >
                                  <Minus size={11} />
                                </button>
                                <span className="pmf-stock-value">{v.stock} in stock</span>
                                <button
                                  className="pmf-stock-btn"
                                  onClick={() => quickAdjustStock(v.id, 1)}
                                  title="Add one unit"
                                >
                                  <Plus size={11} />
                                </button>
                              </div>
                              <div className="pmf-stock-input-group">
                                <input
                                  type="number"
                                  className="pmf-stock-input"
                                  placeholder="e.g. -5 or 20"
                                  value={stockInputs[v.id] ?? ""}
                                  onChange={(e) => handleStockInputChange(v.id, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") applyStockInput(v.id, v.stock);
                                  }}
                                />
                                <button
                                  type="button"
                                  className="pmf-stock-apply"
                                  onClick={() => applyStockInput(v.id, v.stock)}
                                  disabled={isStockInputInvalid(v.id, v.stock)}
                                  title="Apply quantity (positive to add, negative to remove)"
                                >
                                  <Check size={12} />
                                </button>
                              </div>
                            </div>
                          </td>
                          <td></td>
                        </tr>
                      ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Slide-over: Add part */}
      <div className="pmf-overlay" onClick={closePanel} />
      <div className="pmf-panel">
        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", height: "100%" }}>
          <div className="pmf-panel-header">
            <div className="pmf-panel-title">{editingPartId ? "Edit part" : "Add part"}</div>
            <button type="button" className="pmf-panel-close" onClick={closePanel}>
              <X size={15} />
            </button>
          </div>
          <div className="pmf-panel-body">
            <div className="pmf-section-label">Basic info</div>
            <div className="pmf-field">
              <label>Part name<span className="pmf-required">*</span></label>
              <input
                placeholder="e.g. Brake pad set"
                value={data.name}
                onChange={(e) => setData("name", e.target.value)}
              />
              {errors.name && <div className="pmf-error">{errors.name}</div>}
            </div>
            <div className="pmf-field">
              <label>Base SKU<span className="pmf-required">*</span></label>
              <input
                placeholder="e.g. BRK-YAM-001"
                value={data.base_sku}
                onChange={(e) => setData("base_sku", e.target.value)}
              />
              {errors.base_sku && <div className="pmf-error">{errors.base_sku}</div>}
            </div>
            <div className="pmf-field-row">
              <div className="pmf-field">
                <label>Category<span className="pmf-required">*</span></label>
                <SearchableSelect
                  value={data.category_id}
                  onChange={(val) => setData("category_id", val)}
                  options={[
                    { value: "", label: "Select category" },
                    ...categories.map((c) => ({ value: String(c.id), label: c.name })),
                  ]}
                  placeholder="Select category"
                  searchPlaceholder="Search categories…"
                />
                {errors.category_id && <div className="pmf-error">{errors.category_id}</div>}
              </div>
              <div className="pmf-field">
                <label>Brand<span className="pmf-required">*</span></label>
                <SearchableSelect
                  value={data.brand_id}
                  onChange={(val) => setData("brand_id", val)}
                  options={[
                    { value: "", label: "Select brand" },
                    ...brands.map((b) => ({ value: String(b.id), label: b.name })),
                  ]}
                  placeholder="Select brand"
                  searchPlaceholder="Search brands…"
                />
                {errors.brand_id && <div className="pmf-error">{errors.brand_id}</div>}
              </div>
            </div>
            <div className="pmf-field-row">
              <div className="pmf-field">
                <label>Supplier<span className="pmf-required">*</span></label>
                <SearchableSelect
                  value={data.supplier_id}
                  onChange={(val) => setData("supplier_id", val)}
                  options={[
                    { value: "", label: "Select supplier" },
                    ...suppliers.map((s) => ({ value: String(s.id), label: s.name })),
                  ]}
                  placeholder="Select supplier"
                  searchPlaceholder="Search suppliers…"
                />
                {errors.supplier_id && <div className="pmf-error">{errors.supplier_id}</div>}
              </div>
              <div className="pmf-field">
                <label>Unit of measure<span className="pmf-required">*</span></label>
                <select value={data.unit_of_measure} onChange={(e) => setData("unit_of_measure", e.target.value)}>
                  <option value="piece">piece</option>
                  <option value="set">set</option>
                  <option value="kit">kit</option>
                  <option value="liter">liter</option>
                </select>
                {errors.unit_of_measure && <div className="pmf-error">{errors.unit_of_measure}</div>}
              </div>
            </div>
            <div className="pmf-field">
              <label>Description / specs</label>
              <textarea
                rows={3}
                placeholder="Notes visible to staff"
                value={data.description}
                onChange={(e) => setData("description", e.target.value)}
              />
              {errors.description && <div className="pmf-error">{errors.description}</div>}
            </div>

            <div className="pmf-section-label">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Layers size={12} /> Variants
              </span>
              <span className="pmf-section-hint">all fields required</span>
            </div>
            {data.variants.map((variant, index) => (
              <div className="pmf-variant-card" key={variant._key}>
                <div className="pmf-variant-card-top">
                  <span className="pmf-variant-card-label">Variant {index + 1}</span>
                  <button
                    type="button"
                    className="pmf-variant-remove"
                    onClick={() => removeVariantRow(variant._key)}
                    disabled={data.variants.length <= 1}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="pmf-field-row">
                  <div className="pmf-field">
                    <label>Label (optional)</label>
                    <input
                      placeholder="e.g. Front"
                      value={variant.attribute_label}
                      onChange={(e) => updateVariant(variant._key, "attribute_label", e.target.value)}
                    />
                    {errors[`variants.${index}.attribute_label`] && (
                      <div className="pmf-error">{errors[`variants.${index}.attribute_label`]}</div>
                    )}
                  </div>
                  <div className="pmf-field">
                    <label>Variant SKU<span className="pmf-required">*</span></label>
                    <input
                      placeholder="e.g. BRK-YAM-001-F"
                      value={variant.sku}
                      onChange={(e) => updateVariant(variant._key, "sku", e.target.value)}
                    />
                    {errors[`variants.${index}.sku`] && (
                      <div className="pmf-error">{errors[`variants.${index}.sku`]}</div>
                    )}
                  </div>
                </div>

                <div className="pmf-field-row">
                  <div className="pmf-field">
                    <label>Barcode</label>
                    <input
                      value={variant.barcode}
                      onChange={(e) => updateVariant(variant._key, "barcode", e.target.value)}
                    />
                    {errors[`variants.${index}.barcode`] && (
                      <div className="pmf-error">{errors[`variants.${index}.barcode`]}</div>
                    )}
                  </div>
                  <div className="pmf-field">
                    <label>Selling price<span className="pmf-required">*</span></label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={variant.selling_price}
                      onChange={(e) => updateVariant(variant._key, "selling_price", e.target.value)}
                    />
                    {errors[`variants.${index}.selling_price`] && (
                      <div className="pmf-error">{errors[`variants.${index}.selling_price`]}</div>
                    )}
                  </div>
                </div>

                <div className="pmf-field-row">
                  <div className="pmf-field">
                    <label>Cost price<span className="pmf-required">*</span></label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={variant.cost_price}
                      onChange={(e) => updateVariant(variant._key, "cost_price", e.target.value)}
                    />
                    {errors[`variants.${index}.cost_price`] && (
                      <div className="pmf-error">{errors[`variants.${index}.cost_price`]}</div>
                    )}
                  </div>
                  <div className="pmf-field">
                    <label>Opening quantity<span className="pmf-required">*</span></label>
                    <input
                      type="number"
                      min="0"
                      value={variant.quantity}
                      onChange={(e) => updateVariant(variant._key, "quantity", e.target.value)}
                    />
                    {errors[`variants.${index}.quantity`] && (
                      <div className="pmf-error">{errors[`variants.${index}.quantity`]}</div>
                    )}
                  </div>
                </div>

                <div className="pmf-field">
                  <label>Reorder point<span className="pmf-required">*</span></label>
                  <input
                    type="number"
                    min="0"
                    value={variant.reorder_point}
                    onChange={(e) => updateVariant(variant._key, "reorder_point", e.target.value)}
                  />
                  {errors[`variants.${index}.reorder_point`] && (
                    <div className="pmf-error">{errors[`variants.${index}.reorder_point`]}</div>
                  )}
                </div>
              </div>
            ))}
            <button type="button" className="pmf-add-variant" onClick={addVariantRow}>+ Add variant</button>

            <div className="pmf-section-label">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Tag size={12} /> Compatibility
              </span>
            </div>
            {data.compatibilities.map((compatibility, index) => {
              const isKnownMake = VEHICLE_MAKES.includes(compatibility.vehicle_make);
              const showCustomMake =
                compatibility.vehicle_make === CUSTOM_MAKE ||
                (compatibility.vehicle_make && !isKnownMake);
              const models = getModelsForMake(compatibility.vehicle_make);

              return (
                <div className="pmf-variant-card" key={compatibility._key}>
                  <div className="pmf-variant-card-top">
                    <span className="pmf-variant-card-label">Fitment {index + 1}</span>
                    <button
                      type="button"
                      className="pmf-variant-remove"
                      onClick={() => removeCompatibilityRow(compatibility._key)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="pmf-field-row">
                    <div className="pmf-field">
                      <label>Vehicle make</label>
                      {showCustomMake ? (
                        <>
                          <input
                            placeholder="Type the vehicle make"
                            value={compatibility.vehicle_make === CUSTOM_MAKE ? "" : compatibility.vehicle_make}
                            onChange={(e) => updateCompatibility(compatibility._key, "vehicle_make", e.target.value)}
                          />
                          <button
                            type="button"
                            className="pmf-inline-link"
                            onClick={() => updateCompatibilityMake(compatibility._key, "")}
                          >
                            Choose from list instead
                          </button>
                        </>
                      ) : (
                        <SearchableSelect
                          value={compatibility.vehicle_make}
                          onChange={(val) => updateCompatibilityMake(compatibility._key, val)}
                          options={[
                            { value: "", label: "Select make" },
                            ...VEHICLE_MAKES.map((make) => ({ value: make, label: make })),
                            { value: CUSTOM_MAKE, label: "Other (type manually)" },
                          ]}
                          placeholder="Select make"
                          searchPlaceholder="Search makes…"
                        />
                      )}
                      {errors[`compatibilities.${index}.vehicle_make`] && (
                        <div className="pmf-error">{errors[`compatibilities.${index}.vehicle_make`]}</div>
                      )}
                    </div>

                    <div className="pmf-field">
                      <label>Model</label>
                      {showCustomMake ? (
                        <input
                          placeholder="e.g. Mio"
                          value={compatibility.vehicle_model}
                          onChange={(e) => updateCompatibility(compatibility._key, "vehicle_model", e.target.value)}
                        />
                      ) : (
                        <SearchableSelect
                          value={compatibility.vehicle_model}
                          onChange={(val) => updateCompatibility(compatibility._key, "vehicle_model", val)}
                          options={[
                            { value: "", label: compatibility.vehicle_make ? "Select model" : "Select a make first" },
                            ...(compatibility.vehicle_make ? [{ value: ALL_MODELS, label: ALL_MODELS }] : []),
                            ...models.map((model) => ({ value: model, label: model })),
                          ]}
                          placeholder={compatibility.vehicle_make ? "Select model" : "Select a make first"}
                          searchPlaceholder="Search models…"
                          disabled={!compatibility.vehicle_make}
                        />
                      )}
                      {errors[`compatibilities.${index}.vehicle_model`] && (
                        <div className="pmf-error">{errors[`compatibilities.${index}.vehicle_model`]}</div>
                      )}
                    </div>
                  </div>

                  <div className="pmf-field">
                    <label>Year range</label>
                    <input
                      placeholder="e.g. 2026-2027"
                      inputMode="numeric"
                      maxLength={9}
                      value={compatibility.year_range}
                      onChange={(e) =>
                        updateCompatibility(compatibility._key, "year_range", formatYearRange(e.target.value))
                      }
                    />
                    {errors[`compatibilities.${index}.year_range`] && (
                      <div className="pmf-error">{errors[`compatibilities.${index}.year_range`]}</div>
                    )}
                  </div>
                </div>
              );
            })}
            <button type="button" className="pmf-add-variant" onClick={addCompatibilityRow}>+ Add compatibility</button>
          </div>
          <div className="pmf-panel-footer">
            <button type="button" className="pmf-btn-secondary" onClick={closePanel}>Cancel</button>
            <button type="submit" className="pmf-btn-primary" disabled={processing}>
              {processing ? "Saving…" : editingPartId ? "Update part" : "Save part"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

PartsMasterfile.layout = (page) => <AdminLayout children={page} />;