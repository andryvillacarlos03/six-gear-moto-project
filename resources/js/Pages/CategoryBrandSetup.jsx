import React, { useEffect, useMemo, useRef, useState } from "react";
import { Head, router, useForm } from "@inertiajs/react";
import {
  Search,
  ChevronDown,
  Check,
  Plus,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Layers,
  Tag,
  Info,
  AlertTriangle,
  X,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";
import { flashModal } from "@/tools/tools";


function filterTree(nodes, query) {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;

  return nodes
    .map((node) => {
      const children = filterTree(node.children, query);
      const selfMatches = node.name.toLowerCase().includes(q);
      if (!selfMatches && children.length === 0) return null;
      return { ...node, children };
    })
    .filter(Boolean);
}

function flattenCategories(tree, depth = 0) {
  return tree.flatMap((category) => [
    { id: category.id, label: `${"—  ".repeat(depth)}${category.name}` },
    ...flattenCategories(category.children, depth + 1),
  ]);
}

// Rolls up a category's own parts_count with every descendant's, so a
// parent always reflects the true total of parts living anywhere in its
// subtree — used for both the displayed count and the delete-guard.
function getTotalParts(category) {
  return category.children.reduce(
    (sum, child) => sum + getTotalParts(child),
    category.parts_count
  );
}

function SearchableSelect({
  value,
  onChange,
  options,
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
    <div className={`cbs-ssel${disabled ? " is-disabled" : ""}`} ref={containerRef}>
      <button type="button" className="cbs-ssel-trigger" disabled={disabled} onClick={() => setOpen((o) => !o)}>
        <span className={selected ? "" : "cbs-ssel-placeholder"}>{selected ? selected.label : placeholder}</span>
        <ChevronDown size={14} />
      </button>
      {open && !disabled && (
        <div className="cbs-ssel-dropdown">
          <div className="cbs-ssel-search">
            <Search size={13} />
            <input autoFocus placeholder={searchPlaceholder} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="cbs-ssel-list">
            {filtered.length === 0 ? (
              <div className="cbs-ssel-empty">No matches</div>
            ) : (
              filtered.map((opt) => (
                <button
                  type="button"
                  key={opt.value || "__empty"}
                  className={`cbs-ssel-option${opt.value === value ? " is-selected" : ""}`}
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

function Modal({ title, onClose, children }) {
  return (
    <div className="cbs-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cbs-modal">
        <div className="cbs-modal-head">
          <span>{title}</span>
          <button type="button" onClick={onClose} className="cbs-icon-btn" aria-label="Close">
            <X size={15} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Pagination({ meta, onChange }) {
  if (!meta || meta.last_page <= 1) return null;

  const { current_page, last_page, total, per_page } = meta;
  const start = total === 0 ? 0 : (current_page - 1) * per_page + 1;
  const end = Math.min(current_page * per_page, total);

  return (
    <div className="cbs-pagination">
      <span className="cbs-pagination-summary">
        {start}–{end} of {total}
      </span>
      <div className="cbs-pagination-controls">
        <button type="button" className="cbs-btn-ghost" disabled={current_page <= 1} onClick={() => onChange(current_page - 1)}>
          Previous
        </button>
        <span className="cbs-pagination-page">
          Page {current_page} of {last_page}
        </span>
        <button type="button" className="cbs-btn-ghost" disabled={current_page >= last_page} onClick={() => onChange(current_page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

function StatusToggle({ isActive, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!isActive)}
      className={`cbs-toggle${isActive ? " is-on" : ""}`}
      aria-pressed={isActive}
      title={isActive ? "Active — click to deactivate" : "Inactive — click to activate"}
    >
      <span className="cbs-toggle-knob" />
    </button>
  );
}

// --- Categories ---------------------------------------------------------

function CategoryForm({ category, parentOptions, defaultParentId = null, onDone }) {
  const isEdit = Boolean(category);
  const form = useForm({
    parent_id: category?.parent_id ?? defaultParentId,
    name: category?.name ?? "",
    sort_order: category?.sort_order ?? 0,
    is_active: category?.is_active ?? true,
  });

  const submit = (e) => {
    e.preventDefault();
    const options = {
      onSuccess: () => {
        flashModal.toast(isEdit ? "Category updated" : "Category added");
        onDone();
      },
    };
    if (isEdit) {
      form.patch(route("inventory.categories.update", category.id), options);
    } else {
      form.post(route("inventory.categories.store"), options);
    }
  };

  return (
    <form onSubmit={submit} className="cbs-form">
      <div className="cbs-field">
        <label>Name</label>
        <input
          type="text"
          className="cbs-input"
          value={form.data.name}
          onChange={(e) => form.setData("name", e.target.value)}
          autoFocus
        />
        {form.errors.name && <p className="cbs-error">{form.errors.name}</p>}
      </div>

      <div className="cbs-field">
        <label>Parent category</label>
        <SearchableSelect
          value={form.data.parent_id ?? ""}
          onChange={(val) => form.setData("parent_id", val || null)}
          options={[{ value: "", label: "None (top level)" }, ...parentOptions.filter((o) => o.id !== category?.id).map((o) => ({ value: o.id, label: o.label }))]}
          placeholder="None (top level)"
          searchPlaceholder="Search categories…"
        />
        {form.errors.parent_id && <p className="cbs-error">{form.errors.parent_id}</p>}
      </div>

      <div className="cbs-field cbs-field-inline">
        <div>
          <label>Sort order</label>
          <input
            type="number"
            min="0"
            className="cbs-input cbs-input-sm"
            value={form.data.sort_order}
            onChange={(e) => form.setData("sort_order", e.target.value)}
          />
        </div>
        <label className="cbs-checkbox">
          <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData("is_active", e.target.checked)} />
          Active
        </label>
      </div>

      <div className="cbs-form-actions">
        <button type="button" onClick={onDone} className="cbs-btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={form.processing} className="cbs-btn-primary">
          {isEdit ? "Save changes" : "Add category"}
        </button>
      </div>
    </form>
  );
}

function CategoryRows({ nodes, depth, onEdit }) {
  return nodes.flatMap((category) => {
    // Own parts + every descendant's parts. This is what gates the
    // delete button and what gets displayed in the Parts column — a
    // parent is only deletable once nothing in its whole subtree has
    // parts assigned, and the count shown reflects that same total.
    const totalParts = getTotalParts(category);

    const toggleStatus = (isActive) =>
      router.patch(
        route("inventory.categories.status", category.id),
        { is_active: isActive },
        {
          preserveScroll: true,
          onSuccess: () => flashModal.toast(isActive ? "Category activated" : "Category deactivated"),
          onError: () => flashModal.toast("Couldn't update category status", "error"),
        }
      );

    const destroy = () => {
      flashModal.confirmDelete({
        identifier: category.id,
        routeName: "inventory.categories.destroy",
        title: "Delete category?",
        description: `Delete "${category.name}"? This cannot be undone.`,
        confirmIcon: <Trash2 size={20} />,
        errorIcon: <AlertTriangle size={20} />,
      });
    };

    const row = (
      <tr key={category.id}>
        <td style={{ paddingLeft: 14 + depth * 20 }}>
          <span className="cbs-row-name">{category.name}</span>
          <span className="cbs-row-slug">{category.slug}</span>
        </td>
        <td className="num">{totalParts}</td>
        <td>
          <StatusToggle isActive={category.is_active} onChange={toggleStatus} />
        </td>
        <td className="actions">
          <button type="button" className="cbs-icon-btn" onClick={() => onEdit(category)} title="Edit">
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="cbs-icon-btn cbs-icon-btn-danger"
            onClick={destroy}
            disabled={totalParts > 0}
            title={totalParts > 0 ? "Reassign its parts before deleting" : "Delete"}
          >
            <Trash2 size={14} />
          </button>
        </td>
      </tr>
    );

    return [row, ...CategoryRows({ nodes: category.children, depth: depth + 1, onEdit })];
  });
}

function CategoriesPanel({ categories, pagination, onPageChange, loading }) {
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(null); // { category, defaultParentId } | null

  const flatOptions = useMemo(() => flattenCategories(categories), [categories]);
  const visibleTree = useMemo(() => filterTree(categories, query), [categories, query]);
  const totalCount = useMemo(() => flatOptions.length, [flatOptions]);

  return (
    <>
      <div className="cbs-toolbar">
        <div className="cbs-search">
          <Search size={15} color="#8f979b" />
          <input placeholder="Search this page" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <button type="button" className="cbs-btn-primary" onClick={() => setModal({ category: null, defaultParentId: null })}>
          <Plus size={14} /> Add category
        </button>
      </div>

      <div className="cbs-explainer">
        <Info size={14} />
        <span>
          Categories nest under a <b>parent</b> to build the tree used across masterfile and compatibility filters.
          Top-level categories page at 10 per view — a category's children always load with it, so the search box
          only filters what's on the <b>current page</b>. The Parts column shows a category's own parts plus every
          descendant's, and a category can't be deleted while it — or anything nested under it — still has parts
          assigned; reassign or archive those parts first.
        </span>
      </div>

      <div className="cbs-table-wrap">
        {loading && <div className="cbs-table-loading">Loading…</div>}
        {totalCount === 0 ? (
          <div className="cbs-empty">
            <Layers size={22} />
            <div className="cbs-empty-title">No categories yet</div>
            <div className="cbs-empty-sub">Add your first top-level category to start organizing parts.</div>
          </div>
        ) : visibleTree.length === 0 ? (
          <div className="cbs-empty">
            <Search size={22} />
            <div className="cbs-empty-title">No categories match "{query}" on this page</div>
            <div className="cbs-empty-sub">Try a different name, clear the search box, or check another page.</div>
          </div>
        ) : (
          <table className="cbs-table">
            <thead>
              <tr>
                <th>Name</th>
                <th className="num">Parts</th>
                <th>Status</th>
                <th className="actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              <CategoryRows nodes={visibleTree} depth={0} onEdit={(cat) => setModal({ category: cat, defaultParentId: null })} />
            </tbody>
          </table>
        )}
      </div>

      <Pagination meta={pagination} onChange={onPageChange} />

      {modal && (
        <Modal title={modal.category ? "Edit category" : "Add category"} onClose={() => setModal(null)}>
          <CategoryForm
            category={modal.category}
            parentOptions={flatOptions}
            defaultParentId={modal.defaultParentId}
            onDone={() => setModal(null)}
          />
        </Modal>
      )}
    </>
  );
}

// --- Brands ---------------------------------------------------------

function BrandForm({ brand, onDone }) {
  const isEdit = Boolean(brand);
  const form = useForm({
    name: brand?.name ?? "",
    is_active: brand?.is_active ?? true,
    logo: null,
  });
  const [preview, setPreview] = useState(brand?.logo_url ?? null);

  const handleLogoChange = (file) => {
    form.setData("logo", file ?? null);
    setPreview(file ? URL.createObjectURL(file) : brand?.logo_url ?? null);
  };

  const submit = (e) => {
    e.preventDefault();
    const options = {
      forceFormData: true,
      onSuccess: () => {
        flashModal.toast(isEdit ? "Brand updated" : "Brand added");
        onDone();
      },
    };
    if (isEdit) {
      form.transform((data) => ({ ...data, _method: "patch" }));
      form.post(route("inventory.brands.update", brand.id), options);
    } else {
      form.post(route("inventory.brands.store"), options);
    }
  };

  return (
    <form onSubmit={submit} className="cbs-form">
      <div className="cbs-field">
        <label>Name</label>
        <input
          type="text"
          className="cbs-input"
          value={form.data.name}
          onChange={(e) => form.setData("name", e.target.value)}
          autoFocus
        />
        {form.errors.name && <p className="cbs-error">{form.errors.name}</p>}
      </div>

      <div className="cbs-field">
        <label>Logo</label>
        <div className="cbs-logo-row">
          <div className="cbs-logo-thumb">
            {preview ? <img src={preview} alt="" /> : <ImageIcon size={16} color="#8f979b" />}
          </div>
          <input type="file" accept="image/*" onChange={(e) => handleLogoChange(e.target.files[0] ?? null)} className="cbs-file-input" />
        </div>
        {form.errors.logo && <p className="cbs-error">{form.errors.logo}</p>}
      </div>

      <label className="cbs-checkbox">
        <input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData("is_active", e.target.checked)} />
        Active
      </label>

      <div className="cbs-form-actions">
        <button type="button" onClick={onDone} className="cbs-btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={form.processing} className="cbs-btn-primary">
          {isEdit ? "Save changes" : "Add brand"}
        </button>
      </div>
    </form>
  );
}

function BrandsPanel({ brands, pagination, onPageChange, loading }) {
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(null); // { brand } | null

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter((b) => b.name.toLowerCase().includes(q));
  }, [brands, query]);

  const toggleStatus = (brand, isActive) =>
    router.patch(
      route("inventory.brands.status", brand.id),
      { is_active: isActive },
      {
        preserveScroll: true,
        onSuccess: () => flashModal.toast(isActive ? "Brand activated" : "Brand deactivated"),
        onError: () => flashModal.toast("Couldn't update brand status", "error"),
      }
    );

  const destroy = (brand) => {
    flashModal.confirmDelete({
      identifier: brand.id,
      routeName: "inventory.brands.destroy",
      title: "Delete brand?",
      description: `Delete "${brand.name}"? Parts using this brand will become unbranded.`,
      confirmIcon: <Trash2 size={20} />,
      errorIcon: <AlertTriangle size={20} />,
    });
  };

  return (
    <>
      <div className="cbs-toolbar">
        <div className="cbs-search">
          <Search size={15} color="#8f979b" />
          <input placeholder="Search this page" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <button type="button" className="cbs-btn-primary" onClick={() => setModal({ brand: null })}>
          <Plus size={14} /> Add brand
        </button>
      </div>

      <div className="cbs-explainer">
        <Info size={14} />
        <span>
          Brands are flat — no nesting, 10 per page. Deleting one is always allowed; any parts tagged with it simply
          lose their brand rather than being blocked, since brand has no bearing on where a part lives in the catalog.
        </span>
      </div>

      <div className="cbs-table-wrap">
        {loading && <div className="cbs-table-loading">Loading…</div>}
        {brands.length === 0 ? (
          <div className="cbs-empty">
            <Tag size={22} />
            <div className="cbs-empty-title">No brands yet</div>
            <div className="cbs-empty-sub">Add your first brand to start tagging parts by manufacturer.</div>
          </div>
        ) : visible.length === 0 ? (
          <div className="cbs-empty">
            <Search size={22} />
            <div className="cbs-empty-title">No brands match "{query}" on this page</div>
            <div className="cbs-empty-sub">Try a different name, clear the search box, or check another page.</div>
          </div>
        ) : (
          <table className="cbs-table">
            <thead>
              <tr>
                <th>Brand</th>
                <th className="num">Parts</th>
                <th>Status</th>
                <th className="actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((brand) => (
                <tr key={brand.id}>
                  <td>
                    <div className="cbs-brand-cell">
                      <div className="cbs-logo-thumb cbs-logo-thumb-sm">
                        {brand.logo_url ? <img src={brand.logo_url} alt="" /> : brand.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <span className="cbs-row-name">{brand.name}</span>
                        <span className="cbs-row-slug">{brand.slug}</span>
                      </div>
                    </div>
                  </td>
                  <td className="num">{brand.parts_count}</td>
                  <td>
                    <StatusToggle isActive={brand.is_active} onChange={(val) => toggleStatus(brand, val)} />
                  </td>
                  <td className="actions">
                    <button type="button" className="cbs-icon-btn" onClick={() => setModal({ brand })} title="Edit">
                      <Pencil size={14} />
                    </button>
                    <button type="button" className="cbs-icon-btn cbs-icon-btn-danger" onClick={() => destroy(brand)} title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination meta={pagination} onChange={onPageChange} />

      {modal && (
        <Modal title={modal.brand ? "Edit brand" : "Add brand"} onClose={() => setModal(null)}>
          <BrandForm brand={modal.brand} onDone={() => setModal(null)} />
        </Modal>
      )}
    </>
  );
}

// --- Page ---------------------------------------------------------

export default function CategoryBrandSetup({
  categories = [],
  brands = [],
  categoriesPagination = null,
  brandsPagination = null,
}) {
  const [tab, setTab] = useState("categories");
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingBrands, setLoadingBrands] = useState(false);
  const categoryTotal = categoriesPagination?.total ?? flattenCategories(categories).length;
  const brandTotal = brandsPagination?.total ?? brands.length;

  // Both page numbers are always sent together (mirroring the compatibility
  // matrix's combined-filter pattern) so switching one tab's page never
  // resets the other tab's position, even though only one side's props
  // actually change on the response.
  const changeCategoryPage = (page) => {
    setLoadingCategories(true);
    router.get(
      route("inventory.catalog-setup"),
      { category_page: page, brand_page: brandsPagination?.current_page ?? 1 },
      { preserveState: true, preserveScroll: true, only: ["categories", "categoriesPagination"], onFinish: () => setLoadingCategories(false) }
    );
  };

  const changeBrandPage = (page) => {
    setLoadingBrands(true);
    router.get(
      route("inventory.catalog-setup"),
      { category_page: categoriesPagination?.current_page ?? 1, brand_page: page },
      { preserveState: true, preserveScroll: true, only: ["brands", "brandsPagination"], onFinish: () => setLoadingBrands(false) }
    );
  };

  return (
    <div className="cbs-root">
      <Head title="Category Brand Setup"/>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

        .cbs-root {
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
        .cbs-root * { box-sizing: border-box; }

        .cbs-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          margin-bottom: 22px;
          gap: 16px;
          flex-wrap: wrap;
        }
        .cbs-eyebrow {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.06em;
          color: var(--amber);
          margin-bottom: 6px;
        }
        .cbs-title {
          font-family: 'Oswald', sans-serif;
          font-weight: 600;
          font-size: 24px;
          text-transform: uppercase;
          letter-spacing: 0.02em;
        }
        .cbs-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }

        .cbs-mode-toggle {
          display: inline-flex;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 3px;
          gap: 3px;
        }
        .cbs-mode-btn {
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
        .cbs-mode-btn.is-active { background: var(--amber); color: #201803; }
        .cbs-mode-btn:not(.is-active):hover { color: var(--text); }

        .cbs-toolbar { display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; align-items: flex-start; }

        .cbs-search {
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
        .cbs-search input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          color: var(--text);
          font-size: 13px;
          font-family: 'Inter', sans-serif;
        }
        .cbs-search input::placeholder { color: var(--text-muted); }

        .cbs-btn-primary {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: var(--amber);
          color: #201803;
          border: none;
          font-weight: 600;
          font-size: 12.5px;
          padding: 0 14px;
          height: 38px;
          border-radius: 6px;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
        }
        .cbs-btn-primary:hover { filter: brightness(1.06); }
        .cbs-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

        .cbs-btn-ghost {
          background: transparent;
          border: none;
          color: var(--text-muted);
          font-size: 12.5px;
          padding: 0 12px;
          height: 36px;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
        }
        .cbs-btn-ghost:hover { color: var(--text); }

        .cbs-explainer {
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
          margin-bottom: 16px;
        }
        .cbs-explainer svg { flex-shrink: 0; margin-top: 1px; color: var(--amber); }
        .cbs-explainer b { color: var(--text); }

        .cbs-table-wrap {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          overflow: auto;
          position: relative;
        }
        table.cbs-table { border-collapse: collapse; width: 100%; font-size: 12.5px; }
        table.cbs-table thead th {
          text-align: left;
          padding: 10px 14px;
          font-weight: 500;
          font-size: 11px;
          color: var(--text-muted);
          border-bottom: 1px solid var(--border);
          background: var(--surface-raised);
          white-space: nowrap;
        }
        table.cbs-table thead th.num, table.cbs-table td.num { text-align: right; }
        table.cbs-table thead th.actions, table.cbs-table td.actions { text-align: right; }
        table.cbs-table tbody td {
          padding: 10px 14px;
          border-bottom: 1px solid var(--border);
          vertical-align: middle;
        }
        table.cbs-table tbody tr:last-child td { border-bottom: none; }
        table.cbs-table tbody tr:hover { background: rgba(255,255,255,0.02); }

        .cbs-row-name { display: block; font-weight: 500; }
        .cbs-row-slug {
          display: block;
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          color: var(--text-muted);
          margin-top: 2px;
        }

        .cbs-brand-cell { display: flex; align-items: center; gap: 10px; }
        .cbs-logo-thumb {
          width: 40px; height: 40px; border-radius: 6px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          display: flex; align-items: center; justify-content: center;
          font-size: 11px; color: var(--text-muted); font-weight: 600;
          overflow: hidden; flex-shrink: 0;
        }
        .cbs-logo-thumb-sm { width: 32px; height: 32px; }
        .cbs-logo-thumb img { width: 100%; height: 100%; object-fit: contain; }

        .cbs-toggle {
          width: 32px; height: 18px;
          background: var(--border);
          border: none;
          border-radius: 9px;
          position: relative;
          cursor: pointer;
          padding: 2px;
          transition: background 0.15s;
        }
        .cbs-toggle.is-on { background: var(--green); }
        .cbs-toggle-knob {
          display: block;
          width: 14px; height: 14px;
          background: #fff;
          border-radius: 50%;
          transform: translateX(0);
          transition: transform 0.15s;
        }
        .cbs-toggle.is-on .cbs-toggle-knob { transform: translateX(14px); }

        .cbs-icon-btn {
          background: transparent;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 6px;
          border-radius: 5px;
          display: inline-flex;
          margin-left: 2px;
        }
        .cbs-icon-btn:hover { color: var(--text); background: var(--surface-raised); }
        .cbs-icon-btn-danger:hover { color: var(--rust); }
        .cbs-icon-btn:disabled { opacity: 0.3; cursor: not-allowed; }
        .cbs-icon-btn:disabled:hover { background: transparent; color: var(--text-muted); }

        .cbs-table-loading {
          position: absolute; inset: 0;
          background: rgba(23,25,27,0.55);
          display: flex; align-items: center; justify-content: center;
          color: var(--text-muted); font-size: 12.5px; z-index: 15;
        }

        .cbs-pagination {
          display: flex; align-items: center; justify-content: space-between;
          margin-top: 12px; flex-wrap: wrap; gap: 10px;
        }
        .cbs-pagination-summary { font-size: 12px; color: var(--text-muted); }
        .cbs-pagination-controls { display: flex; align-items: center; gap: 10px; }
        .cbs-pagination-controls .cbs-btn-ghost {
          border: 1px solid var(--border); border-radius: 6px; padding: 0 12px;
        }
        .cbs-pagination-controls .cbs-btn-ghost:disabled { opacity: 0.35; cursor: not-allowed; }
        .cbs-pagination-page { font-size: 12px; color: var(--text-muted); white-space: nowrap; }

        .cbs-empty { padding: 40px 20px; text-align: center; color: var(--text-muted); }
        .cbs-empty svg { margin-bottom: 10px; opacity: 0.6; }
        .cbs-empty-title { font-size: 13.5px; color: var(--text); margin-bottom: 4px; }
        .cbs-empty-sub { font-size: 12px; }

        .cbs-ssel { position: relative; min-width: 190px; }
        .cbs-ssel.is-disabled { opacity: 0.5; }
        .cbs-ssel-trigger {
          width: 100%; height: 38px; display: flex; align-items: center; justify-content: space-between;
          gap: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: 6px;
          color: var(--text); font-size: 13px; padding: 0 10px; font-family: 'Inter', sans-serif; cursor: pointer;
        }
        .cbs-ssel-trigger:hover { border-color: var(--amber-dim); }
        .cbs-ssel-placeholder { color: var(--text-muted); }
        .cbs-ssel-dropdown {
          position: absolute; top: calc(100% + 4px); left: 0; width: 100%; min-width: 220px;
          background: var(--surface-raised); border: 1px solid var(--border); border-radius: 8px;
          z-index: 40; box-shadow: 0 10px 24px rgba(0,0,0,0.4); overflow: hidden;
        }
        .cbs-ssel-search { display: flex; align-items: center; gap: 6px; padding: 9px 10px; border-bottom: 1px solid var(--border); color: var(--text-muted); }
        .cbs-ssel-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 12.5px; font-family: 'Inter', sans-serif; }
        .cbs-ssel-list { max-height: 220px; overflow-y: auto; padding: 4px; }
        .cbs-ssel-option { width: 100%; text-align: left; background: transparent; border: none; color: var(--text); font-size: 13px; padding: 8px 9px; border-radius: 5px; cursor: pointer; font-family: 'Inter', sans-serif; }
        .cbs-ssel-option:hover { background: var(--surface); }
        .cbs-ssel-option.is-selected { color: var(--amber); font-weight: 600; }
        .cbs-ssel-empty { padding: 14px 10px; text-align: center; color: var(--text-muted); font-size: 12.5px; }

        .cbs-modal-backdrop {
          position: fixed; inset: 0; background: rgba(0,0,0,0.6);
          display: flex; align-items: center; justify-content: center;
          padding: 16px; z-index: 50;
        }
        .cbs-modal {
          width: 100%; max-width: 420px;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 20px;
        }
        .cbs-modal-head {
          display: flex; align-items: center; justify-content: space-between;
          font-size: 14px; font-weight: 600; margin-bottom: 16px;
        }

        .cbs-form { display: flex; flex-direction: column; gap: 14px; }
        .cbs-field label { display: block; font-size: 12px; color: var(--text-muted); margin-bottom: 5px; }
        .cbs-field-inline { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
        .cbs-input {
          width: 100%; height: 36px; background: var(--surface); border: 1px solid var(--border);
          border-radius: 6px; color: var(--text); font-size: 13px; padding: 0 10px; font-family: 'Inter', sans-serif;
        }
        .cbs-input:focus { outline: none; border-color: var(--amber-dim); }
        .cbs-input-sm { width: 100px; }
        .cbs-error { margin-top: 5px; font-size: 11.5px; color: var(--rust); }
        .cbs-checkbox { display: flex; align-items: center; gap: 7px; font-size: 13px; color: var(--text); cursor: pointer; }
        .cbs-logo-row { display: flex; align-items: center; gap: 10px; }
        .cbs-file-input { font-size: 12px; color: var(--text-muted); flex: 1; }
        .cbs-form-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
      `}</style>

      <div className="cbs-header">
        <div>
          <div className="cbs-eyebrow">CATALOG STRUCTURE</div>
          <div className="cbs-title">Category &amp; brand setup</div>
          <div className="cbs-subtitle">
            {categoryTotal} top-level categor{categoryTotal === 1 ? "y" : "ies"} &middot; {brandTotal} brand{brandTotal === 1 ? "" : "s"}
          </div>
        </div>
        <div className="cbs-mode-toggle">
          <button type="button" className={`cbs-mode-btn${tab === "categories" ? " is-active" : ""}`} onClick={() => setTab("categories")}>
            <Layers size={14} /> Categories
          </button>
          <button type="button" className={`cbs-mode-btn${tab === "brands" ? " is-active" : ""}`} onClick={() => setTab("brands")}>
            <Tag size={14} /> Brands
          </button>
        </div>
      </div>

      {tab === "categories" ? (
        <CategoriesPanel
          categories={categories}
          pagination={categoriesPagination}
          onPageChange={changeCategoryPage}
          loading={loadingCategories}
        />
      ) : (
        <BrandsPanel brands={brands} pagination={brandsPagination} onPageChange={changeBrandPage} loading={loadingBrands} />
      )}
    </div>
  );
}

CategoryBrandSetup.layout = (page) => <AdminLayout children={page} />;