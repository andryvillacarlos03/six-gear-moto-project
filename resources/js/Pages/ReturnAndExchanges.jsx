import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Head, router, useForm } from "@inertiajs/react";
import { Search, RotateCcw, CheckCircle2, Loader2, SlidersHorizontal, X as XIcon, ChevronDown } from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// RETURNS & EXCHANGES — wired to real data via Inertia. `receipts` /
// `search` / `selectedReceipt` / `lastReturn` all come from
// PointOfSaleManagementController@return_exchange_index. Selecting a
// receipt and searching both do partial reloads (only the props that
// changed), submitting the return posts to pos.returns.store.
//
// RECEIPT LIST SCALING: `receipts` is expected to be a Laravel
// paginator payload — { data, current_page, last_page, total, per_page }
// — so the sidebar can load more as the cashier scrolls instead of
// shipping every sale on first render. A plain array still works (it's
// treated as a single, already-complete page) so this keeps working
// before the backend switches to paginate(). Filters (date range,
// sort, payment method) are sent as query params alongside `q`; pass
// the currently-applied set back as a `filters` prop so a shared/
// bookmarked URL restores the same view.
// ---------------------------------------------------------------------

const RETURN_REASONS = ["Defective", "Wrong item", "Changed mind", "Exchange for different item"];

const REFUND_METHODS = [
  { key: "cash", label: "Cash refund" },
  { key: "store_credit", label: "Store credit" },
  { key: "exchange", label: "Exchange item" },
];

const DATE_RANGES = [
  { key: "all", label: "All time" },
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
];

const SORTS = [
  { key: "newest", label: "Newest first" },
  { key: "oldest", label: "Oldest first" },
  { key: "highest", label: "Highest total" },
];

const PAYMENT_METHODS = [
  { key: "all", label: "Any payment method" },
  { key: "cash", label: "Cash" },
  { key: "card", label: "Card" },
  { key: "gcash", label: "GCash" },
];

const peso = (n) => `₱${Number(n ?? 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

// Matches routes/web.php: GET return-exchanges.index at /return-exchanges,
// POST pos.returns.store at /pos/returns. Swap for route('return-exchanges.index')
// / route('pos.returns.store') if Ziggy is set up in this project.
const RETURNS_INDEX_PATH = "/return-exchanges";
const RETURNS_STORE_PATH = "/pos/returns";

/**
 * Accepts either a Laravel paginator payload ({ data, current_page,
 * last_page, total, per_page }) or a plain array (treated as one
 * complete, unpaginated page) so this component works whether or not
 * the backend has switched to paginate() yet.
 */
function normalizeReceiptsPage(receiptsProp) {
  if (receiptsProp && Array.isArray(receiptsProp.data)) {
    return {
      data: receiptsProp.data,
      currentPage: receiptsProp.current_page ?? 1,
      lastPage: receiptsProp.last_page ?? 1,
      total: receiptsProp.total ?? receiptsProp.data.length,
      perPage: receiptsProp.per_page ?? receiptsProp.data.length,
    };
  }
  const arr = Array.isArray(receiptsProp) ? receiptsProp : [];
  return { data: arr, currentPage: 1, lastPage: 1, total: arr.length, perPage: arr.length || 1 };
}

export default function ReturnsExchanges({
  receipts = [],
  search: initialSearch = "",
  filters: initialFilters = {},
  selectedReceipt = null,
  lastReturn = null,
}) {
  const [search, setSearch] = useState(initialSearch);
  const [dateRange, setDateRange] = useState(initialFilters.date_range ?? "all");
  const [sort, setSort] = useState(initialFilters.sort ?? "newest");
  const [paymentMethod, setPaymentMethod] = useState(initialFilters.payment_method ?? "all");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const initialPage = useMemo(() => normalizeReceiptsPage(receipts), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [receiptList, setReceiptList] = useState(initialPage.data);
  const [pageMeta, setPageMeta] = useState({
    currentPage: initialPage.currentPage,
    lastPage: initialPage.lastPage,
    total: initialPage.total,
  });

  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingReceipt, setLoadingReceipt] = useState(false);
  const [selections, setSelections] = useState({}); // { [sale_item_id]: { checked, quantity, reason } }
  const debounceRef = useRef(null);
  const skipNextFilterEffect = useRef(true);
  const listRef = useRef(null);

  const { data, setData, post, transform, processing, errors, reset, clearErrors } = useForm({
    sale_id: selectedReceipt?.id ?? "",
    refund_method: "cash",
    notes: "",
  });

  // Reset item selections whenever a different receipt is loaded.
  useEffect(() => {
    setSelections({});
    clearErrors();
    setData("sale_id", selectedReceipt?.id ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReceipt?.id]);

  const activeFilterCount = [dateRange !== "all", sort !== "newest", paymentMethod !== "all"].filter(Boolean).length;

  /**
   * Shared fetcher for both "filters changed" (replace the list, back
   * to page 1) and "load more" (append the next page). `append` also
   * decides which loading flag to flip so the search box and the
   * bottom-of-list spinner don't fight over the same indicator.
   */
  const fetchReceipts = useCallback(
    (pageNumber, { append }) => {
      const params = {
        q: search,
        date_range: dateRange,
        sort,
        payment_method: paymentMethod,
        page: pageNumber,
      };
      if (selectedReceipt?.id) params.receipt = selectedReceipt.id;

      const setLoadingFlag = append ? setLoadingMore : setSearching;
      setLoadingFlag(true);

      router.get(RETURNS_INDEX_PATH, params, {
        preserveState: true,
        preserveScroll: true,
        replace: true,
        only: ["receipts", "search", "filters"],
        onSuccess: (page) => {
          const fresh = normalizeReceiptsPage(page.props.receipts);
          setPageMeta({ currentPage: fresh.currentPage, lastPage: fresh.lastPage, total: fresh.total });
          setReceiptList((prev) => (append ? [...prev, ...fresh.data] : fresh.data));
        },
        onFinish: () => setLoadingFlag(false),
      });
    },
    [search, dateRange, sort, paymentMethod, selectedReceipt?.id]
  );

  // Debounced re-fetch (page 1, replacing the list) whenever the
  // search text or any filter changes.
  useEffect(() => {
    if (skipNextFilterEffect.current) {
      skipNextFilterEffect.current = false;
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchReceipts(1, { append: false }), 300);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, dateRange, sort, paymentMethod]);

  const loadMore = useCallback(() => {
    if (loadingMore || pageMeta.currentPage >= pageMeta.lastPage) return;
    fetchReceipts(pageMeta.currentPage + 1, { append: true });
  }, [loadingMore, pageMeta, fetchReceipts]);

  // Auto-load the next page once the cashier scrolls near the bottom
  // of the receipt list, so paging feels continuous — the "Load more"
  // button still exists underneath as a visible, keyboard-reachable
  // fallback for anyone who'd rather click than scroll.
  const handleListScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 96;
    if (nearBottom) loadMore();
  };

  const clearFilters = () => {
    setDateRange("all");
    setSort("newest");
    setPaymentMethod("all");
  };

  const selectReceipt = (id) => {
    if (id === selectedReceipt?.id) return;
    setLoadingReceipt(true);
    router.get(
      RETURNS_INDEX_PATH,
      { q: search, date_range: dateRange, sort, payment_method: paymentMethod, receipt: id },
      {
        preserveState: true,
        preserveScroll: true,
        replace: true,
        only: ["selectedReceipt"],
        onFinish: () => setLoadingReceipt(false),
      }
    );
  };

  const toggle = (item) =>
    setSelections((prev) => {
      const wasChecked = !!prev[item.sale_item_id]?.checked;
      return {
        ...prev,
        [item.sale_item_id]: {
          checked: !wasChecked,
          quantity: prev[item.sale_item_id]?.quantity ?? 1,
          reason: prev[item.sale_item_id]?.reason ?? RETURN_REASONS[0],
        },
      };
    });

  const setQuantity = (item, qty) => {
    const clamped = Math.max(1, Math.min(item.qty_returnable, Number(qty) || 1));
    setSelections((prev) => ({
      ...prev,
      [item.sale_item_id]: { ...prev[item.sale_item_id], quantity: clamped },
    }));
  };

  const setReason = (id, val) =>
    setSelections((prev) => ({ ...prev, [id]: { ...prev[id], reason: val } }));

  const selectedItems = useMemo(
    () => Object.entries(selections).filter(([, v]) => v.checked),
    [selections]
  );
  const selectedCount = selectedItems.length;

  const refundPreview = useMemo(() => {
    if (!selectedReceipt) return 0;
    return selectedItems.reduce((sum, [saleItemId, sel]) => {
      const item = selectedReceipt.items.find((i) => i.sale_item_id === saleItemId);
      return sum + (item ? item.price * sel.quantity : 0);
    }, 0);
  }, [selectedItems, selectedReceipt]);

  const submit = (e) => {
    e.preventDefault();
    if (!selectedReceipt || selectedCount === 0) return;

    const items = selectedItems.map(([saleItemId, sel]) => ({
      sale_item_id: saleItemId,
      quantity: sel.quantity,
      reason: sel.reason,
    }));

    // useForm's post() only ever sends the fields tracked in its own
    // `data` state — items isn't one of them, so transform() injects
    // it (and the resolved sale_id) into the payload right at submit
    // time. This keeps using useForm's post(), so errors.items /
    // errors.refund_method below keep populating on validation failure.
    transform((formData) => ({
      ...formData,
      sale_id: selectedReceipt.id,
      items,
    }));

    post(RETURNS_STORE_PATH, {
      preserveScroll: true,
      onSuccess: () => {
        setSelections({});
        reset("notes");
      },
    });
  };

  return (
    <div className="rex-root">
      <Head title="Return and Exchanges"/>
      <div className="rex-header">
        <div className="rex-eyebrow">POINT OF SALE / RETURNS &amp; EXCHANGES</div>
        <h1 className="rex-title">Returns &amp; Exchanges</h1>
        <p className="rex-subtitle">Look up a past sale to process a return, refund, or exchange.</p>
      </div>

      <div className="rex-layout">
        <div className="rex-panel">
          <div className="rex-panel-title">Find a receipt</div>

          <div className="rex-search">
            <Search size={14} />
            <input
              placeholder="Search OR number…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {searching && <Loader2 size={14} className="rex-spin" />}
          </div>

          <div className="rex-filter-bar">
            <button
              type="button"
              className={`rex-filter-toggle ${filtersOpen ? "is-open" : ""}`}
              onClick={() => setFiltersOpen((v) => !v)}
            >
              <SlidersHorizontal size={13} />
              Filters
              {activeFilterCount > 0 && <span className="rex-filter-badge">{activeFilterCount}</span>}
              <ChevronDown size={13} className="rex-filter-chevron" />
            </button>
            {activeFilterCount > 0 && (
              <button type="button" className="rex-filter-clear" onClick={clearFilters}>
                <XIcon size={11} />
                Clear
              </button>
            )}
          </div>

          {filtersOpen && (
            <div className="rex-filter-drawer">
              <div className="rex-filter-group">
                <div className="rex-filter-label">Date range</div>
                <div className="rex-chip-row">
                  {DATE_RANGES.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      className={`rex-filter-chip-btn ${dateRange === r.key ? "is-active" : ""}`}
                      onClick={() => setDateRange(r.key)}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rex-filter-group rex-filter-group-row">
                <div>
                  <div className="rex-filter-label">Sort</div>
                  <select className="rex-filter-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                    {SORTS.map((s) => (
                      <option key={s.key} value={s.key}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="rex-filter-label">Payment</div>
                  <select
                    className="rex-filter-select"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    {PAYMENT_METHODS.map((p) => (
                      <option key={p.key} value={p.key}>{p.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          <div className="rex-result-count">
            {pageMeta.total > 0
              ? `Showing ${receiptList.length} of ${pageMeta.total.toLocaleString()} receipts`
              : searching
              ? "Searching…"
              : "No receipts match these filters"}
          </div>

          <div className="rex-receipt-list" ref={listRef} onScroll={handleListScroll}>
            {receiptList.length === 0 ? (
              <div className="rex-empty">
                {search || activeFilterCount > 0
                  ? "Nothing matches this search and filter combination."
                  : "No completed sales yet."}
              </div>
            ) : (
              <>
                {receiptList.map((r) => (
                  <div
                    key={r.id}
                    className={`rex-receipt-row ${selectedReceipt?.id === r.id ? "is-selected" : ""}`}
                    onClick={() => selectReceipt(r.id)}
                  >
                    <div className="rex-receipt-row-top">
                      <span className="rex-receipt-id">{r.or_number}</span>
                      <span className="rex-receipt-total">{peso(r.total)}</span>
                    </div>
                    <div className="rex-receipt-meta">
                      {r.date} · {r.cashier}
                      {r.payment_method && <span className="rex-receipt-pill">{r.payment_method}</span>}
                    </div>
                  </div>
                ))}

                {pageMeta.currentPage < pageMeta.lastPage ? (
                  <button type="button" className="rex-load-more" onClick={loadMore} disabled={loadingMore}>
                    {loadingMore ? (
                      <>
                        <Loader2 size={13} className="rex-spin" />
                        Loading more…
                      </>
                    ) : (
                      "Load more receipts"
                    )}
                  </button>
                ) : (
                  receiptList.length > 0 && <div className="rex-list-end">You've reached the end of the list.</div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="rex-panel">
          <div className="rex-panel-title">Select items to return / exchange</div>

          {!selectedReceipt ? (
            <div className="rex-empty">Select a receipt on the left to get started.</div>
          ) : loadingReceipt ? (
            <div className="rex-empty">Loading receipt…</div>
          ) : (
            <form onSubmit={submit}>
              {selectedReceipt.items.map((item) => {
                const sel = selections[item.sale_item_id];
                const fullyReturned = item.qty_returnable === 0;

                return (
                  <label
                    key={item.sale_item_id}
                    className={`rex-item-row ${fullyReturned ? "is-disabled" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={!!sel?.checked}
                      disabled={fullyReturned}
                      onChange={() => toggle(item)}
                    />
                    <div className="rex-item-main">
                      <div className="rex-item-name">{item.name}</div>
                      <div className="rex-item-sku">
                        {item.sku} · Bought {item.qty_purchased} · {peso(item.price)} each
                        {item.qty_returned > 0 && ` · ${item.qty_returned} already returned`}
                      </div>

                      {fullyReturned && <div className="rex-fully-returned">Fully returned</div>}

                      {sel?.checked && !fullyReturned && (
                        <div className="rex-item-controls">
                          <select
                            className="rex-reason-select"
                            value={sel.reason}
                            onChange={(e) => setReason(item.sale_item_id, e.target.value)}
                            onClick={(e) => e.preventDefault()}
                          >
                            {RETURN_REASONS.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>

                          <input
                            type="number"
                            className="rex-qty-input"
                            min={1}
                            max={item.qty_returnable}
                            value={sel.quantity}
                            onClick={(e) => e.preventDefault()}
                            onChange={(e) => setQuantity(item, e.target.value)}
                          />
                          <span className="rex-qty-max">/ {item.qty_returnable} max</span>
                        </div>
                      )}
                    </div>
                  </label>
                );
              })}

              <div className="rex-panel-title rex-panel-title-inner">Refund method</div>
              <div className="rex-refund-methods">
                {REFUND_METHODS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    className={`rex-refund-chip ${data.refund_method === m.key ? "is-active" : ""}`}
                    onClick={() => setData("refund_method", m.key)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              {errors.refund_method && <div className="rex-error">{errors.refund_method}</div>}

              <div className="rex-notes">
                <textarea
                  placeholder="Notes (optional)"
                  value={data.notes}
                  onChange={(e) => setData("notes", e.target.value)}
                />
              </div>

              {errors.items && <div className="rex-error">{errors.items}</div>}

              <div className="rex-submit-row">
                <div className="rex-refund-preview">
                  {selectedCount > 0 && <>Refund preview: {peso(refundPreview)}</>}
                </div>
                <button type="submit" className="rex-submit" disabled={selectedCount === 0 || processing}>
                  <RotateCcw size={14} />
                  {processing ? "Processing…" : `Process return (${selectedCount})`}
                </button>
              </div>

              {lastReturn && lastReturn.or_number === selectedReceipt.or_number && (
                <div className="rex-confirm">
                  <CheckCircle2 size={15} />
                  Return {lastReturn.rma_number} processed against {lastReturn.or_number} —{" "}
                  {peso(lastReturn.refund_amount)} refunded via{" "}
                  {REFUND_METHODS.find((m) => m.key === lastReturn.refund_method)?.label ?? lastReturn.refund_method}.
                  Stock updated.
                </div>
              )}
            </form>
          )}
        </div>
      </div>

      <style>{`
        .rex-root {
          --bg: #17191b;
          --surface: #1e2224;
          --surface-raised: #262b2e;
          --surface-sunken: #141617;
          --border: #33383b;
          --text: #eae7e0;
          --text-muted: #8f979b;
          --amber: #e2a336;
          --amber-dim: #6b552a;
          --green: #7cb88a;
          --red: #d9756c;

          font-family: 'Inter', sans-serif;
          background: var(--bg);
          color: var(--text);
          min-height: 100vh;
          box-sizing: border-box;
          padding: 24px 28px 40px;
        }
        .rex-root * { box-sizing: border-box; }

        .rex-header { margin-bottom: 20px; }
        .rex-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .rex-title { font-size: 22px; font-weight: 700; margin: 0; }
        .rex-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }

        .rex-layout { display: grid; grid-template-columns: 360px 1fr; gap: 16px; align-items: start; }
        .rex-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; }
        .rex-panel-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); font-weight: 600; padding: 16px 18px; border-bottom: 1px solid var(--border); }
        .rex-panel-title-inner { border-top: 1px solid var(--border); }

        .rex-search { display: flex; align-items: center; gap: 8px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; padding: 0 10px; height: 36px; margin: 14px 16px 10px; }
        .rex-search svg { color: var(--text-muted); flex-shrink: 0; }
        .rex-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 13px; font-family: 'Inter', sans-serif; }
        .rex-spin { animation: rex-spin 0.8s linear infinite; }
        @keyframes rex-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

        .rex-filter-bar { display: flex; align-items: center; justify-content: space-between; padding: 0 16px 10px; }
        .rex-filter-toggle {
          display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--text-muted);
          background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; height: 28px; padding: 0 10px;
          cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rex-filter-toggle.is-open { color: var(--text); border-color: var(--amber-dim); }
        .rex-filter-chevron { transition: transform 0.15s ease; }
        .rex-filter-toggle.is-open .rex-filter-chevron { transform: rotate(180deg); }
        .rex-filter-badge {
          background: var(--amber); color: #201803; font-size: 10px; font-weight: 700; border-radius: 100px;
          min-width: 15px; height: 15px; display: inline-flex; align-items: center; justify-content: center; padding: 0 4px;
        }
        .rex-filter-clear {
          display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: var(--text-muted);
          background: transparent; border: none; cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rex-filter-clear:hover { color: var(--red); }

        .rex-filter-drawer { padding: 0 16px 14px; display: flex; flex-direction: column; gap: 12px; border-bottom: 1px solid var(--border); margin-bottom: 4px; padding-bottom: 16px; }
        .rex-filter-label { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--text-muted); margin-bottom: 6px; }
        .rex-chip-row { display: flex; gap: 6px; flex-wrap: wrap; }
        .rex-filter-chip-btn {
          font-size: 11px; padding: 0 10px; height: 26px; border-radius: 100px; border: 1px solid var(--border);
          background: var(--surface-sunken); color: var(--text-muted); cursor: pointer; font-family: 'Inter', sans-serif;
        }
        .rex-filter-chip-btn.is-active { color: var(--amber); border-color: var(--amber-dim); background: rgba(226,163,54,0.08); }
        .rex-filter-group-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .rex-filter-select {
          width: 100%; height: 30px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px;
          color: var(--text); font-size: 11.5px; padding: 0 8px; font-family: 'Inter', sans-serif;
        }

        .rex-result-count { font-size: 11px; color: var(--text-muted); padding: 0 16px 8px; }

        .rex-empty { padding: 20px 16px; text-align: center; color: var(--text-muted); font-size: 12.5px; }

        .rex-receipt-list { max-height: 520px; overflow-y: auto; }
        .rex-receipt-row { padding: 12px 16px; border-top: 1px solid var(--border); cursor: pointer; }
        .rex-receipt-row:hover { background: var(--surface-raised); }
        .rex-receipt-row.is-selected { background: var(--surface-raised); box-shadow: inset 2px 0 0 var(--amber); }
        .rex-receipt-row-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .rex-receipt-id { font-family: 'JetBrains Mono', monospace; font-size: 12.5px; font-weight: 600; }
        .rex-receipt-total { font-family: 'JetBrains Mono', monospace; font-size: 12px; color: var(--amber); }
        .rex-receipt-meta { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-muted); margin-top: 3px; }
        .rex-receipt-pill { font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.03em; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 4px; padding: 1px 5px; color: var(--text-muted); }

        .rex-load-more {
          width: calc(100% - 32px); margin: 12px 16px; height: 34px; border-radius: 6px; border: 1px solid var(--border);
          background: var(--surface-sunken); color: var(--text-muted); font-size: 11.5px; cursor: pointer;
          display: flex; align-items: center; justify-content: center; gap: 7px; font-family: 'Inter', sans-serif;
        }
        .rex-load-more:hover:not(:disabled) { color: var(--text); border-color: var(--amber-dim); }
        .rex-load-more:disabled { cursor: default; opacity: 0.7; }
        .rex-list-end { text-align: center; font-size: 11px; color: var(--text-muted); padding: 14px 16px; }

        .rex-item-row { display: flex; align-items: flex-start; gap: 10px; padding: 12px 18px; border-bottom: 1px solid var(--border); }
        .rex-item-row.is-disabled { opacity: 0.5; }
        .rex-item-row input[type="checkbox"] { margin-top: 4px; }
        .rex-item-main { flex: 1; }
        .rex-item-name { font-size: 13px; font-weight: 600; }
        .rex-item-sku { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; color: var(--text-muted); margin-top: 2px; }
        .rex-fully-returned { font-size: 10.5px; color: var(--red); margin-top: 4px; }

        .rex-item-controls { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
        .rex-reason-select { height: 28px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 5px; color: var(--text); font-size: 11px; padding: 0 6px; font-family: 'Inter', sans-serif; }
        .rex-qty-input { width: 50px; height: 28px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 5px; color: var(--text); font-size: 11px; padding: 0 6px; font-family: 'Inter', sans-serif; }
        .rex-qty-max { font-size: 10.5px; color: var(--text-muted); }

        .rex-refund-methods { display: flex; gap: 8px; padding: 14px 18px; flex-wrap: wrap; }
        .rex-refund-chip { font-size: 11.5px; padding: 0 12px; height: 30px; border-radius: 100px; border: 1px solid var(--border); background: var(--surface-sunken); color: var(--text-muted); cursor: pointer; }
        .rex-refund-chip.is-active { color: var(--amber); border-color: var(--amber-dim); background: rgba(226,163,54,0.08); }

        .rex-notes { padding: 0 18px 14px; }
        .rex-notes textarea { width: 100%; min-height: 60px; resize: vertical; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px; color: var(--text); font-size: 12.5px; font-family: 'Inter', sans-serif; padding: 8px 10px; }

        .rex-error { margin: 0 18px 12px; color: var(--red); font-size: 11.5px; }

        .rex-submit-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 8px 18px 18px; }
        .rex-refund-preview { font-size: 12px; color: var(--text-muted); }
        .rex-submit { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 18px; background: var(--amber); color: #201803; border: none; border-radius: 8px; font-weight: 700; font-size: 12.5px; cursor: pointer; font-family: 'Inter', sans-serif; white-space: nowrap; }
        .rex-submit:disabled { opacity: 0.5; cursor: not-allowed; }
        .rex-confirm { display: flex; align-items: center; gap: 8px; margin: 0 18px 18px; padding: 10px 14px; background: rgba(124,184,138,0.08); border: 1px solid rgba(124,184,138,0.25); color: var(--green); border-radius: 8px; font-size: 12.5px; }

        @media (max-width: 900px) {
          .rex-layout { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}

ReturnsExchanges.layout = (page) => <AdminLayout children={page}/>;