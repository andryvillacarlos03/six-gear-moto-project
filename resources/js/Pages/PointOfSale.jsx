import React, { useEffect, useRef, useState } from "react";
import { Head, router, usePage } from "@inertiajs/react";
import {
  ScanBarcode,
  Search,
  ShoppingCart,
  Receipt as ReceiptIcon,
  Plus,
  Minus,
  Trash2,
  Banknote,
  CreditCard,
  Smartphone,
  Printer,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  X,
  User,
  Clock,
} from "lucide-react";

import AdminLayout from "@/Layouts/AdminLayout";

// ---------------------------------------------------------------------
// POS TERMINAL — Cashiering → Cart & Transaction → Receipt is one
// continuous sale flow, so it stays as tabs within a single page (cart
// state has to survive the trip between them). Product catalog,
// pricing, stock checks, and the OR number all come from the backend.
// ---------------------------------------------------------------------

const peso = (n) => `₱${Number(n ?? 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

const TABS = [
  { key: "cashiering", label: "Cashiering", icon: ScanBarcode },
  { key: "cart", label: "Cart & Transaction", icon: ShoppingCart },
  { key: "receipt", label: "Receipt", icon: ReceiptIcon },
];

const EMPTY_PAGE = { data: [], current_page: 1, last_page: 1, total: 0, from: 0, to: 0 };

// Debounces typed search input so the cashiering grid doesn't round-trip
// to the server on every keystroke — only once typing pauses.
function useDebouncedValue(value, delayMs) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export default function PointOfSale({
  products = EMPTY_PAGE,
  categories = ["All"],
  filters = { q: "", category: "All" },
  lastSale = null,
  initialTab = "cashiering",
}) {
  const { auth } = usePage().props;
  const cashierName = auth?.user?.name ?? "You";

  const [activeTab, setActiveTab] = useState(lastSale ? "receipt" : initialTab);

  const [cart, setCart] = useState([]);
  const [discountPct, setDiscountPct] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [amountTendered, setAmountTendered] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);

  // Land on the receipt tab whenever the server hands back a freshly
  // completed sale (i.e. right after a successful checkout redirect).
  useEffect(() => {
    if (lastSale) setActiveTab("receipt");
  }, [lastSale]);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === product.id);
      if (existing) {
        return prev.map((c) => (c.id === product.id ? { ...c, qty: Math.min(c.qty + 1, product.stock) } : c));
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const setQty = (id, qty, max) =>
    setCart((prev) => prev.map((c) => (c.id === id ? { ...c, qty: Math.max(1, Math.min(max, qty)) } : c)));

  const removeFromCart = (id) => setCart((prev) => prev.filter((c) => c.id !== id));

  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  const discountAmount = subtotal * (discountPct / 100);
  const netAmount = subtotal - discountAmount;
  const total = netAmount;
  const tendered = Number(amountTendered) || 0;
  const change = Math.max(0, tendered - total);

  const completeSale = () => {
    setCheckoutError(null);
    setSubmitting(true);

    router.post(
      route("pos.sales.store"),
      {
        items: cart.map((c) => ({ part_variant_id: c.id, quantity: c.qty })),
        discount_pct: discountPct,
        payment_method: paymentMethod,
        amount_tendered: paymentMethod === "cash" ? tendered : total,
      },
      {
        preserveScroll: true,
        onSuccess: () => {
          setCart([]);
          setDiscountPct(0);
          setAmountTendered("");
        },
        onError: (errors) => {
          setCheckoutError(Object.values(errors)[0] ?? "Couldn't complete the sale. Please try again.");
        },
        onFinish: () => setSubmitting(false),
      }
    );
  };

  return (
    <div className="pos-root">
      <Head title="Point of Sale"/>
      <div className="pos-header">
        <div>
          <div className="pos-eyebrow">POINT OF SALE</div>
          <h1 className="pos-title">POS Terminal</h1>
        </div>
        <div className="pos-shift">
          <User size={13} />
          <span>Cashier: {cashierName}</span>
          <span className="pos-shift-dot" />
          <Clock size={13} />
          <span>Shift started 8:00 AM</span>
        </div>
      </div>

      <div className="pos-tabs">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              className={`pos-tab ${active ? "is-active" : ""}`}
              onClick={() => setActiveTab(tab.key)}
              title={tab.label}
            >
              <Icon size={14} />
              <span className="pos-tab-label">{tab.label}</span>
              {tab.key === "cart" && cart.length > 0 && <span className="pos-tab-badge">{cart.length}</span>}
            </button>
          );
        })}
      </div>

      <div className="pos-body">
        {activeTab === "cashiering" && (
          <CashieringTab products={products} categories={categories} filters={filters} onAdd={addToCart} cartCount={cart.length} />
        )}
        {activeTab === "cart" && (
          <CartTab
            cart={cart}
            setQty={setQty}
            removeFromCart={removeFromCart}
            discountPct={discountPct}
            setDiscountPct={setDiscountPct}
            subtotal={subtotal}
            discountAmount={discountAmount}
            total={total}
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            amountTendered={amountTendered}
            setAmountTendered={setAmountTendered}
            change={change}
            onComplete={completeSale}
            submitting={submitting}
            checkoutError={checkoutError}
          />
        )}
        {activeTab === "receipt" && <ReceiptTab sale={lastSale} />}
      </div>

      <style>{`
        .pos-root {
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
          --red: #d9695f;
          --green: #7cb88a;
          --sky: #6fa8c9;
          --focus-ring: rgba(226, 163, 54, 0.4);

          font-family: 'Inter', sans-serif;
          background: var(--bg);
          color: var(--text);
          min-height: 100vh;
          box-sizing: border-box;
          padding: 24px 28px 40px;
        }
        .pos-root * { box-sizing: border-box; }

        /* Smooth UI Transitions */
        button, input, .pos-product-card, .pos-search-row {
          transition: all 0.2s ease;
        }

        .pos-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 16px; gap: 16px; flex-wrap: wrap; }
        .pos-eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 11px; letter-spacing: 0.06em; color: var(--amber); margin-bottom: 6px; }
        .pos-title { font-size: 22px; font-weight: 700; margin: 0; letter-spacing: -0.02em; }
        .pos-shift { display: flex; align-items: center; gap: 7px; font-size: 12px; color: var(--text-muted); background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 8px 14px; }
        .pos-shift-dot { width: 3px; height: 3px; border-radius: 50%; background: var(--text-muted); }

        .pos-tabs { display: flex; gap: 6px; margin-bottom: 18px; flex-wrap: wrap; border-bottom: 1px solid var(--border); padding-bottom: 2px; }
        .pos-tab {
          display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 600; color: var(--text-muted);
          background: transparent; border: none; border-bottom: 2px solid transparent; padding: 10px 14px; cursor: pointer;
          font-family: 'Inter', sans-serif; outline: none;
        }
        .pos-tab:hover, .pos-tab:focus-visible { color: var(--text); }
        .pos-tab.is-active { color: var(--amber); border-bottom-color: var(--amber); }
        .pos-tab-label { white-space: nowrap; }
        .pos-tab-badge { background: var(--amber); color: #201803; font-size: 10px; font-weight: 700; border-radius: 100px; padding: 1px 6px; }

        .pos-body { min-height: 400px; }

        /* --- Cashiering tab --- */
        .pos-cashier-layout { display: grid; grid-template-columns: 1fr 260px; gap: 16px; align-items: start; }
        .pos-search-row { display: flex; align-items: center; gap: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 0 14px; height: 44px; margin-bottom: 14px; }
        .pos-search-row:focus-within { border-color: var(--amber); box-shadow: 0 0 0 3px var(--focus-ring); }
        .pos-search-row svg { color: var(--text-muted); flex-shrink: 0; }
        .pos-search-row input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 14px; font-family: 'Inter', sans-serif; min-width: 120px; }
        .pos-search-clear { flex-shrink: 0; background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 4px; display: flex; }
        .pos-search-clear:hover { color: var(--text); }
        .pos-scan-hint { flex-shrink: 0; font-size: 11px; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; }

        .pos-cashier-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
        .pos-results-count { font-size: 11.5px; color: var(--text-muted); white-space: nowrap; }

        .pos-scan-notice {
          display: flex; align-items: center; gap: 7px; background: rgba(217,105,95,0.1); border: 1px solid var(--red);
          color: var(--red); border-radius: 8px; padding: 8px 12px; font-size: 12px; margin-bottom: 12px;
        }

        .pos-cat-select-wrap { position: relative; width: 240px; max-width: 100%; }
        .pos-cat-select-trigger {
          display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; height: 40px;
          background: var(--surface); border: 1px solid var(--border); border-radius: 8px; color: var(--text);
          font-size: 12.5px; font-family: 'Inter', sans-serif; padding: 0 12px; cursor: pointer; outline: none;
        }
        .pos-cat-select-trigger:hover, .pos-cat-select-trigger:focus-visible { border-color: var(--amber-dim); }
        .pos-cat-select-trigger.is-open { border-color: var(--amber); box-shadow: 0 0 0 3px var(--focus-ring); }
        .pos-cat-select-trigger svg { color: var(--text-muted); flex-shrink: 0; }
        .pos-cat-select-value { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

        .pos-cat-dropdown {
          position: absolute; top: calc(100% + 6px); left: 0; width: 100%; min-width: 220px; z-index: 20;
          background: var(--surface-raised); border: 1px solid var(--border); border-radius: 10px;
          box-shadow: 0 12px 30px rgba(0,0,0,0.4); overflow: hidden;
        }
        .pos-cat-dropdown-search { display: flex; align-items: center; gap: 8px; padding: 9px 12px; border-bottom: 1px solid var(--border); }
        .pos-cat-dropdown-search svg { color: var(--text-muted); flex-shrink: 0; }
        .pos-cat-dropdown-search input { flex: 1; background: transparent; border: none; outline: none; color: var(--text); font-size: 12.5px; font-family: 'Inter', sans-serif; }

        .pos-cat-dropdown-list { max-height: 240px; overflow-y: auto; padding: 4px; display: flex; flex-direction: column; gap: 1px; }
        .pos-cat-dropdown-item {
          text-align: left; padding: 9px 10px; border-radius: 6px; font-size: 12.5px; color: var(--text-muted);
          background: transparent; border: none; cursor: pointer; font-family: 'Inter', sans-serif; outline: none;
        }
        .pos-cat-dropdown-item:hover, .pos-cat-dropdown-item:focus-visible { background: var(--surface-sunken); color: var(--text); }
        .pos-cat-dropdown-item.is-active { color: var(--amber); background: rgba(226,163,54,0.1); font-weight: 600; }
        .pos-cat-dropdown-empty { padding: 14px 10px; text-align: center; font-size: 11.5px; color: var(--text-muted); }

        .pos-product-grid-wrap { position: relative; min-height: 120px; transition: opacity 0.15s ease; }
        .pos-product-grid-wrap.is-loading { opacity: 0.5; pointer-events: none; }

        .pos-product-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
        .pos-product-card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px; display: flex; flex-direction: column; gap: 8px; }
        .pos-product-card:hover { border-color: var(--amber-dim); }
        .pos-product-name { font-size: 13px; font-weight: 600; line-height: 1.3; }
        .pos-product-sku { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; color: var(--text-muted); }
        .pos-product-foot { display: flex; align-items: center; justify-content: space-between; margin-top: auto; }
        .pos-product-price { font-size: 14px; font-weight: 700; color: var(--amber); }
        .pos-product-stock { font-size: 10.5px; color: var(--text-muted); }
        .pos-add-btn {
          display: flex; align-items: center; justify-content: center; gap: 5px; width: 100%; height: 32px;
          background: var(--surface-raised); border: 1px solid var(--border); border-radius: 6px; color: var(--text);
          font-size: 11.5px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif; outline: none;
        }
        .pos-add-btn:hover:not(:disabled), .pos-add-btn:focus-visible:not(:disabled) { border-color: var(--amber); color: var(--amber); background: rgba(226, 163, 54, 0.05); }
        .pos-add-btn:disabled { opacity: 0.45; cursor: not-allowed; }

        .pos-pagination { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 18px; }
        .pos-page-btn {
          height: 32px; padding: 0 14px; border-radius: 7px; background: var(--surface); border: 1px solid var(--border);
          color: var(--text); font-size: 12px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif; outline: none;
        }
        .pos-page-btn:hover:not(:disabled), .pos-page-btn:focus-visible:not(:disabled) { border-color: var(--amber-dim); color: var(--amber); }
        .pos-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .pos-page-numbers { display: flex; align-items: center; gap: 4px; }
        .pos-page-num {
          width: 30px; height: 30px; border-radius: 7px; background: transparent; border: 1px solid transparent;
          color: var(--text-muted); font-size: 12px; font-family: 'JetBrains Mono', monospace; cursor: pointer; outline: none;
        }
        .pos-page-num:hover, .pos-page-num:focus-visible { border-color: var(--border); color: var(--text); }
        .pos-page-num.is-active { background: var(--amber); border-color: var(--amber); color: #201803; font-weight: 700; }
        .pos-page-ellipsis { color: var(--text-muted); font-size: 12px; padding: 0 2px; }

        .pos-mini-cart { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 16px; position: sticky; top: 16px; }
        .pos-mini-cart-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); font-weight: 600; margin-bottom: 10px; }
        .pos-mini-cart-empty { font-size: 12px; color: var(--text-muted); text-align: center; padding: 20px 0; }

        /* --- Cart tab --- */
        .pos-cart-layout { display: grid; grid-template-columns: 1fr 340px; gap: 16px; align-items: start; }
        .pos-panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; }
        .pos-panel-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); font-weight: 600; padding: 16px 18px; border-bottom: 1px solid var(--border); }

        .pos-cart-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .pos-cart-table th { text-align: left; font-size: 10.5px; text-transform: uppercase; color: var(--text-muted); font-weight: 600; padding: 12px 16px 8px; }
        .pos-cart-table th.pos-num { text-align: right; }
        .pos-cart-table td { padding: 10px 16px; border-top: 1px solid var(--border); vertical-align: middle; }
        .pos-cart-table td.pos-num { text-align: right; font-family: 'JetBrains Mono', monospace; }
        .pos-cart-name { font-weight: 600; }
        .pos-cart-sku { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; color: var(--text-muted); }

        .pos-qty-control { display: inline-flex; align-items: center; gap: 6px; }
        .pos-qty-btn { width: 22px; height: 22px; border-radius: 5px; background: var(--surface-sunken); border: 1px solid var(--border); color: var(--text); display: flex; align-items: center; justify-content: center; cursor: pointer; outline: none; }
        .pos-qty-btn:hover, .pos-qty-btn:focus-visible { border-color: var(--amber); color: var(--amber); }
        .pos-qty-val { width: 24px; text-align: center; font-family: 'JetBrains Mono', monospace; font-size: 12px; }
        .pos-remove-btn { background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 4px; outline: none; border-radius: 4px; }
        .pos-remove-btn:hover, .pos-remove-btn:focus-visible { color: var(--red); background: rgba(217, 105, 95, 0.1); }

        .pos-cart-empty { padding: 60px 16px; text-align: center; color: var(--text-muted); font-size: 12.5px; }

        .pos-summary { padding: 16px 18px; display: flex; flex-direction: column; gap: 10px; }
        .pos-summary-row { display: flex; justify-content: space-between; font-size: 12.5px; color: var(--text-muted); align-items: center; }
        .pos-summary-row.pos-total { font-size: 16px; font-weight: 700; color: var(--text); border-top: 1px solid var(--border); padding-top: 10px; margin-top: 2px; }
        .pos-discount-input { width: 56px; height: 24px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 5px; color: var(--text); text-align: right; font-size: 11.5px; padding: 0 6px; font-family: 'JetBrains Mono', monospace; outline: none; }
        .pos-discount-input:focus { border-color: var(--amber); box-shadow: 0 0 0 2px var(--focus-ring); }

        .pos-pay-methods { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 4px; }
        .pos-pay-btn { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 4px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-sunken); color: var(--text-muted); cursor: pointer; font-size: 10.5px; font-family: 'Inter', sans-serif; outline: none; }
        .pos-pay-btn:hover, .pos-pay-btn:focus-visible { border-color: var(--amber-dim); }
        .pos-pay-btn.is-active { border-color: var(--amber); color: var(--amber); background: rgba(226,163,54,0.08); }

        .pos-tender-input {
          width: 100%; height: 38px; background: var(--surface-sunken); border: 1px solid var(--border); border-radius: 6px;
          color: var(--text); font-size: 14px; padding: 0 12px; font-family: 'JetBrains Mono', monospace; margin-top: 6px; outline: none;
        }
        .pos-tender-input:focus { border-color: var(--amber); box-shadow: 0 0 0 3px var(--focus-ring); }
        .pos-change-row { display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; color: var(--green); margin-top: 6px; }

        .pos-checkout-error {
          display: flex; align-items: flex-start; gap: 8px; background: rgba(217,105,95,0.1); border: 1px solid var(--red);
          color: var(--red); border-radius: 8px; padding: 10px 12px; font-size: 12px; line-height: 1.4;
        }

        .pos-complete-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 44px; margin-top: 10px;
          background: var(--amber); color: #201803; border: none; border-radius: 8px; font-weight: 700; font-size: 13px; cursor: pointer;
          font-family: 'Inter', sans-serif; outline: none;
        }
        .pos-complete-btn:hover:not(:disabled), .pos-complete-btn:focus-visible:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
        .pos-complete-btn:active:not(:disabled) { transform: translateY(0); }
        .pos-complete-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        /* --- Receipt tab --- */
        .pos-receipt-wrap { display: flex; justify-content: center; }
        .pos-receipt-paper {
          width: 340px; background: #f4f1ea; color: #1c1c1c; border-radius: 6px; padding: 24px 20px;
          font-family: 'JetBrains Mono', monospace; font-size: 12px; box-shadow: 0 12px 40px rgba(0,0,0,0.4);
        }
        .pos-receipt-store { text-align: center; font-weight: 700; font-size: 14px; }
        .pos-receipt-sub { text-align: center; font-size: 10.5px; color: #555; margin-top: 2px; }
        .pos-receipt-divider { border-top: 1px dashed #999; margin: 12px 0; }
        .pos-receipt-line { display: flex; justify-content: space-between; margin-bottom: 4px; }
        .pos-receipt-item-name { flex: 1; }
        .pos-receipt-total-line { display: flex; justify-content: space-between; font-weight: 700; font-size: 13px; margin-top: 6px; }
        .pos-receipt-footer { text-align: center; margin-top: 14px; font-size: 10.5px; color: #555; }
        .pos-receipt-barcode { text-align: center; font-size: 22px; letter-spacing: 2px; margin-top: 10px; }

        .pos-receipt-actions { display: flex; justify-content: center; gap: 8px; margin-top: 18px; }
        .pos-receipt-btn { display: flex; align-items: center; gap: 7px; height: 38px; padding: 0 16px; border-radius: 8px; font-size: 12.5px; font-weight: 600; cursor: pointer; font-family: 'Inter', sans-serif; border: none; outline: none; }
        .pos-receipt-btn.primary { background: var(--amber); color: #201803; }
        .pos-receipt-btn.primary:hover, .pos-receipt-btn.primary:focus-visible { filter: brightness(1.1); transform: translateY(-1px); }

        .pos-empty-state { padding: 60px 16px; text-align: center; color: var(--text-muted); font-size: 13px; }

        .pos-cart-table-scroll { overflow-x: auto; }

        /* --- Responsive breakpoints --- */
        @media (max-width: 1000px) {
          .pos-cashier-layout, .pos-cart-layout { grid-template-columns: 1fr; }
          .pos-mini-cart { position: static; }
        }

        @media (max-width: 780px) {
          .pos-root { padding: 18px 16px 32px; }
          .pos-title { font-size: 19px; }
          .pos-product-grid { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 10px; }
          .pos-cart-table th.pos-price, .pos-cart-table td.pos-price { display: none; }
        }

        @media (max-width: 640px) {
          .pos-search-row { flex-wrap: wrap; height: auto; padding: 10px 14px; }
          .pos-scan-hint { width: 100%; padding-left: 24px; }
          .pos-qty-btn { width: 28px; height: 28px; }
          .pos-receipt-paper { width: 100%; }
        }

        @media (max-width: 560px) {
          .pos-tab-label { display: none; }
          .pos-tab { padding: 10px; }
          .pos-shift { font-size: 11px; padding: 7px 10px; }
          .pos-product-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
          .pos-cat-select-wrap { width: 100%; }
          .pos-cashier-toolbar { flex-direction: column; align-items: stretch; }
          .pos-results-count { text-align: right; }
          .pos-pay-methods { gap: 5px; }
          .pos-pay-btn { font-size: 9.5px; padding: 8px 2px; }
        }

        @media (max-width: 420px) {
          .pos-product-grid { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; }
          .pos-header { gap: 10px; }
        }

        /* --- Print: show only the receipt, nothing else on the page --- */
        @media print {
          body * { visibility: hidden; }
          .pos-print-target, .pos-print-target * { visibility: visible; }
          .pos-print-target {
            position: absolute; top: 0; left: 50%; transform: translateX(-50%);
            width: 340px; margin: 0; box-shadow: none; border-radius: 0; border: 1px solid #1c1c1c;
          }
          .pos-no-print { display: none !important; }
        }
      `}</style>
    </div>
  );
}

// --- Category filter: dropdown with its own search box, so picking one
// category out of a long list never means scanning or scrolling chips ---

function CategorySelect({ categories, category, setCategory }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const filtered = categories.filter((c) => c.toLowerCase().includes(search.trim().toLowerCase()));

  useEffect(() => {
    if (open) {
      setSearch("");
      // Wait a tick so the input exists before focusing it.
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const choose = (c) => {
    setCategory(c);
    setOpen(false);
  };

  return (
    <div className="pos-cat-select-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`pos-cat-select-trigger ${open ? "is-open" : ""}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="pos-cat-select-value">{category}</span>
        <ChevronDown size={14} />
      </button>

      {open && (
        <div className="pos-cat-dropdown">
          <div className="pos-cat-dropdown-search">
            <Search size={13} />
            <input
              ref={inputRef}
              placeholder="Search categories…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filtered.length > 0) choose(filtered[0]);
                if (e.key === "Escape") setOpen(false);
              }}
            />
          </div>
          <div className="pos-cat-dropdown-list">
            {filtered.length === 0 ? (
              <div className="pos-cat-dropdown-empty">No categories match "{search}"</div>
            ) : (
              filtered.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`pos-cat-dropdown-item ${category === c ? "is-active" : ""}`}
                  onClick={() => choose(c)}
                >
                  {c}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// --- Tab: Cashiering ----------------------------------------------------

function CashieringTab({ products, categories, filters, onAdd, cartCount }) {
  const [queryInput, setQueryInput] = useState(filters.q || "");
  const [category, setCategory] = useState(filters.category || "All");
  const [loading, setLoading] = useState(false);
  const [recentlyAdded, setRecentlyAdded] = useState(null);
  const [scanNotice, setScanNotice] = useState(null);

  const debouncedQuery = useDebouncedValue(queryInput, 400);
  const isFirstRun = useRef(true);
  const searchInputRef = useRef(null);

  // F2 makes good on the scanner hint below — jumps focus to the search
  // box from anywhere on the tab, the way a dedicated scanner input would.
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "F2") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const goToServer = (overrides = {}) => {
    router.get(
      route("pos.index"),
      {
        q: overrides.q ?? queryInput,
        category: overrides.category ?? category,
        page: overrides.page ?? 1,
      },
      {
        preserveState: true,
        preserveScroll: true,
        replace: true,
        only: ["products", "filters"],
        onStart: () => setLoading(true),
        onFinish: () => setLoading(false),
      }
    );
  };

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    goToServer({ q: debouncedQuery, page: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery]);

  const handleCategoryChange = (next) => {
    setCategory(next);
    goToServer({ category: next, page: 1 });
  };

  const goToPage = (page) => goToServer({ page });

  const handleAdd = (product) => {
    if (product.stock <= 0) return;
    onAdd(product);
    setRecentlyAdded(product.id);
    setTimeout(() => setRecentlyAdded(null), 600);
  };

  const handleSearchKeyDown = async (e) => {
    if (e.key !== "Enter") return;
    const code = queryInput.trim();
    if (!code) return;

    const onScreen = products.data.find(
      (p) => (p.barcode && p.barcode.toLowerCase() === code.toLowerCase()) || p.sku.toLowerCase() === code.toLowerCase()
    );

    if (onScreen) {
      handleAdd(onScreen);
      setQueryInput("");
      setScanNotice(null);
      return;
    }

    setScanNotice(null);
    try {
      const res = await fetch(`${route("pos.products.lookup")}?barcode=${encodeURIComponent(code)}`, {
        headers: { Accept: "application/json" },
        credentials: "same-origin",
      });
      const data = await res.json();

      if (data.product && data.product.stock > 0) {
        handleAdd(data.product);
        setQueryInput("");
      } else if (data.product) {
        setScanNotice({ type: "error", message: `${data.product.name} is out of stock.` });
      } else {
        setScanNotice({ type: "error", message: `No part matches "${code}".` });
      }
    } catch {
      setScanNotice({ type: "error", message: "Couldn't reach the catalog — try again." });
    }
  };

  const clearSearch = () => {
    setQueryInput("");
    setScanNotice(null);
    goToServer({ q: "", page: 1 });
  };

  return (
    <div className="pos-cashier-layout">
      <div>
        <div className="pos-search-row">
          <ScanBarcode size={16} />
          <input
            ref={searchInputRef}
            placeholder="Scan barcode or search part name / SKU…"
            value={queryInput}
            onChange={(e) => {
              setQueryInput(e.target.value);
              setScanNotice(null);
            }}
            onKeyDown={handleSearchKeyDown}
          />
          {queryInput && (
            <button type="button" className="pos-search-clear" onClick={clearSearch} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
          <span className="pos-scan-hint">F2 to focus · Enter to add scan</span>
        </div>

        {scanNotice && (
          <div className="pos-scan-notice">
            <AlertTriangle size={13} />
            <span>{scanNotice.message}</span>
          </div>
        )}

        <div className="pos-cashier-toolbar">
          <CategorySelect categories={categories} category={category} setCategory={handleCategoryChange} />
          <div className="pos-results-count">
            {products.total > 0
              ? `Showing ${products.from}–${products.to} of ${products.total} parts`
              : loading
              ? "Searching…"
              : "No parts match that search."}
          </div>
        </div>

        <div className={`pos-product-grid-wrap ${loading ? "is-loading" : ""}`}>
          <div className="pos-product-grid">
            {products.data.map((product) => (
              <div key={product.id} className="pos-product-card">
                <div className="pos-product-name">{product.name}</div>
                <div className="pos-product-sku">{product.sku}</div>
                <div className="pos-product-foot">
                  <span className="pos-product-price">{peso(product.price)}</span>
                  <span className="pos-product-stock">
                    {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                  </span>
                </div>
                <button
                  type="button"
                  className="pos-add-btn"
                  disabled={product.stock <= 0}
                  onClick={() => handleAdd(product)}
                >
                  {recentlyAdded === product.id ? <CheckCircle2 size={13} /> : <Plus size={13} />}
                  {recentlyAdded === product.id ? "Added" : product.stock <= 0 ? "Out of stock" : "Add to cart"}
                </button>
              </div>
            ))}
            {products.data.length === 0 && !loading && (
              <div className="pos-empty-state" style={{ gridColumn: "1 / -1" }}>
                No parts match that search.
              </div>
            )}
          </div>
        </div>

        <Pagination page={products} onNavigate={goToPage} />
      </div>

      <div className="pos-mini-cart">
        <div className="pos-mini-cart-title">Current transaction ({cartCount})</div>
        {cartCount === 0 ? (
          <div className="pos-mini-cart-empty">Scan or tap a product to start a sale.</div>
        ) : (
          <div className="pos-mini-cart-empty">
            {cartCount} item{cartCount > 1 ? "s" : ""} added — switch to the Cart & Transaction tab to check out.
          </div>
        )}
      </div>
    </div>
  );
}

// --- Pagination for the cashiering grid ---

function Pagination({ page, onNavigate }) {
  if (!page || page.last_page <= 1) return null;

  const current = page.current_page;
  const last = page.last_page;

  const windowStart = Math.max(2, current - 1);
  const windowEnd = Math.min(last - 1, current + 1);

  const items = [1];
  if (windowStart > 2) items.push("gap-start");
  for (let p = windowStart; p <= windowEnd; p++) items.push(p);
  if (windowEnd < last - 1) items.push("gap-end");
  if (last > 1) items.push(last);

  return (
    <div className="pos-pagination">
      <button type="button" className="pos-page-btn" disabled={current <= 1} onClick={() => onNavigate(current - 1)}>
        Prev
      </button>

      <div className="pos-page-numbers">
        {items.map((item, i) =>
          typeof item === "number" ? (
            <button
              key={item}
              type="button"
              className={`pos-page-num ${item === current ? "is-active" : ""}`}
              onClick={() => onNavigate(item)}
            >
              {item}
            </button>
          ) : (
            <span key={`${item}-${i}`} className="pos-page-ellipsis">
              …
            </span>
          )
        )}
      </div>

      <button type="button" className="pos-page-btn" disabled={current >= last} onClick={() => onNavigate(current + 1)}>
        Next
      </button>
    </div>
  );
}

// --- Tab: Cart & Transaction ---------------------------------------------

function CartTab({
  cart,
  setQty,
  removeFromCart,
  discountPct,
  setDiscountPct,
  subtotal,
  discountAmount,
  total,
  paymentMethod,
  setPaymentMethod,
  amountTendered,
  setAmountTendered,
  change,
  onComplete,
  submitting,
  checkoutError,
}) {
  const canComplete =
    cart.length > 0 && !submitting && (paymentMethod !== "cash" || Number(amountTendered) >= total);

  return (
    <div className="pos-cart-layout">
      <div className="pos-panel">
        <div className="pos-panel-title">Cart items</div>
        {cart.length === 0 ? (
          <div className="pos-cart-empty">
            No items yet — add products from the Cashiering tab.
          </div>
        ) : (
          <div className="pos-cart-table-scroll">
          <table className="pos-cart-table">
            <thead>
              <tr>
                <th>Item</th>
                <th className="pos-num pos-price">Price</th>
                <th className="pos-num">Qty</th>
                <th className="pos-num">Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="pos-cart-name">{item.name}</div>
                    <div className="pos-cart-sku">{item.sku}</div>
                  </td>
                  <td className="pos-num pos-price">{peso(item.price)}</td>
                  <td className="pos-num">
                    <div className="pos-qty-control">
                      <button type="button" className="pos-qty-btn" onClick={() => setQty(item.id, item.qty - 1, item.stock)}>
                        <Minus size={11} />
                      </button>
                      <span className="pos-qty-val">{item.qty}</span>
                      <button type="button" className="pos-qty-btn" onClick={() => setQty(item.id, item.qty + 1, item.stock)}>
                        <Plus size={11} />
                      </button>
                    </div>
                  </td>
                  <td className="pos-num">{peso(item.price * item.qty)}</td>
                  <td>
                    <button type="button" className="pos-remove-btn" onClick={() => removeFromCart(item.id)}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>

      <div className="pos-panel">
        <div className="pos-panel-title">Checkout</div>
        <div className="pos-summary">
          {checkoutError && (
            <div className="pos-checkout-error">
              <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{checkoutError}</span>
            </div>
          )}

          <div className="pos-summary-row">
            <span>Subtotal</span>
            <span>{peso(subtotal)}</span>
          </div>
          <div className="pos-summary-row">
            <span>Discount (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              className="pos-discount-input"
              value={discountPct}
              onChange={(e) => setDiscountPct(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
            />
          </div>
          <div className="pos-summary-row">
            <span>Discount amount</span>
            <span>-{peso(discountAmount)}</span>
          </div>
          <div className="pos-summary-row pos-total">
            <span>Total</span>
            <span>{peso(total)}</span>
          </div>

          <div className="pos-pay-methods">
            <button type="button" className={`pos-pay-btn ${paymentMethod === "cash" ? "is-active" : ""}`} onClick={() => setPaymentMethod("cash")}>
              <Banknote size={16} />
              Cash
            </button>
            <button type="button" className={`pos-pay-btn ${paymentMethod === "card" ? "is-active" : ""}`} onClick={() => setPaymentMethod("card")}>
              <CreditCard size={16} />
              Card
            </button>
            <button type="button" className={`pos-pay-btn ${paymentMethod === "gcash" ? "is-active" : ""}`} onClick={() => setPaymentMethod("gcash")}>
              <Smartphone size={16} />
              GCash
            </button>
          </div>

          {paymentMethod === "cash" && (
            <>
              <input
                type="number"
                placeholder="Amount tendered"
                className="pos-tender-input"
                value={amountTendered}
                onChange={(e) => setAmountTendered(e.target.value)}
              />
              <div className="pos-change-row">
                <span>Change</span>
                <span>{peso(change)}</span>
              </div>
            </>
          )}

          <button type="button" className="pos-complete-btn" disabled={!canComplete} onClick={onComplete}>
            <CheckCircle2 size={16} />
            {submitting ? "Processing…" : "Complete sale"}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Tab: Receipt ---------------------------------------------------------

function ReceiptTab({ sale }) {
  if (!sale) {
    return (
      <div className="pos-empty-state">
        <ReceiptIcon size={22} style={{ marginBottom: 10, opacity: 0.6 }} />
        <div>No completed sale yet — finish a transaction in the Cart tab to preview its receipt here.</div>
      </div>
    );
  }

  return (
    <div>
      <div className="pos-receipt-wrap">
        <div className="pos-receipt-paper pos-print-target">
          <div className="pos-receipt-store">SIX GEAR MOTO PARTS</div>
          <div className="pos-receipt-sub">Lapu-Lapu City, Cebu</div>
          <div className="pos-receipt-divider" />
          <div className="pos-receipt-line">
            <span>OR #</span>
            <span>{sale.or_number}</span>
          </div>
          <div className="pos-receipt-line">
            <span>Date</span>
            <span>{sale.date}</span>
          </div>
          <div className="pos-receipt-line">
            <span>Cashier</span>
            <span>{sale.cashier}</span>
          </div>
          <div className="pos-receipt-divider" />
          {sale.items.map((item) => (
            <div key={item.id} className="pos-receipt-line">
              <span className="pos-receipt-item-name">
                {item.name} x{item.qty}
              </span>
              <span>{peso(item.price * item.qty)}</span>
            </div>
          ))}
          <div className="pos-receipt-divider" />
          <div className="pos-receipt-line">
            <span>Subtotal</span>
            <span>{peso(sale.subtotal)}</span>
          </div>
          <div className="pos-receipt-line">
            <span>Discount ({sale.discountPct}%)</span>
            <span>-{peso(sale.discountAmount)}</span>
          </div>
          <div className="pos-receipt-total-line">
            <span>TOTAL</span>
            <span>{peso(sale.total)}</span>
          </div>
          <div className="pos-receipt-divider" />
          <div className="pos-receipt-line">
            <span>Payment ({sale.paymentMethod.toUpperCase()})</span>
            <span>{peso(sale.tendered || sale.total)}</span>
          </div>
          {sale.paymentMethod === "cash" && (
            <div className="pos-receipt-line">
              <span>Change</span>
              <span>{peso(sale.change)}</span>
            </div>
          )}
          <div className="pos-receipt-footer">Thank you for your purchase! No returns after 7 days.</div>
          <div className="pos-receipt-barcode">▌▍▎▌▍▌▎▍▌ {sale.or_number} ▌▍▎▌▍▌▎▍▌</div>
        </div>
      </div>

      <div className="pos-receipt-actions pos-no-print">
        <button type="button" className="pos-receipt-btn primary" onClick={() => window.print()}>
          <Printer size={14} />
          Print receipt
        </button>
      </div>
    </div>
  );
}

PointOfSale.layout = (page) => <AdminLayout children={page} />;