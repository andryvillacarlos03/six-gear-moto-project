import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import Swal from "sweetalert2";
import { router } from "@inertiajs/react";
import { renderToString } from "react-dom/server";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function capitalFirstsLetter(text) {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Title-cases every word, e.g. "store manager" -> "Store Manager"
export function toTitleCase(text) {
  if (!text) return "";
  return text
    .toLowerCase()
    .split(/\s+/)
    .map((w) => capitalFirstsLetter(w))
    .join(" ");
}

export function can(permission, userPermissions = {}) {
  if (!permission || !userPermissions) return false;

  if (Array.isArray(userPermissions)) {
    return userPermissions.includes(permission);
  }

  return !!userPermissions[permission];
}

export function canAny(permissions = [], userPermissions = {}) {
  if (!permissions.length) return false;
  return permissions.some((p) => can(p, userPermissions));
}

// Requires every permission in the list, rather than any one of them
export function canAll(permissions = [], userPermissions = {}) {
  if (!permissions.length) return false;
  return permissions.every((p) => can(p, userPermissions));
}

export function formatDate(date, includeTime = true) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (isNaN(parsedDate.getTime())) {
    return "—";
  }

  const options = {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(includeTime && { hour: "2-digit", minute: "2-digit", hour12: true }),
  };

  return parsedDate.toLocaleString("en-PH", options);
}

export function stripTimeToDateString(dateInput) {
  if (!dateInput) return "";

  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Relative time ("3 min ago", "2 days ago"), for last-active / last-updated columns.
// Backend timestamps like "YYYY-MM-DD HH:mm:ss" need the space swapped for "T"
// before Date() will parse them consistently across browsers.
export function timeAgo(dateInput) {
  if (!dateInput) return "Never";

  const normalized =
    typeof dateInput === "string" ? dateInput.replace(" ", "T") : dateInput;
  const date = new Date(normalized);
  if (isNaN(date.getTime())) return "—";

  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "Just now";

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;

  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} day${diffDay > 1 ? "s" : ""} ago`;

  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth} month${diffMonth > 1 ? "s" : ""} ago`;

  const diffYear = Math.floor(diffMonth / 12);
  return `${diffYear} year${diffYear > 1 ? "s" : ""} ago`;
}

export function formatNumber(number) {
  if (number === null || number === undefined) return "0";
  return new Intl.NumberFormat("en-US").format(number);
}

// Currency formatting — defaults to PHP peso since dates already use en-PH
export function formatCurrency(amount, currency = "PHP") {
  if (amount === null || amount === undefined || isNaN(amount)) return "—";
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency,
  }).format(amount);
}

// "1234" -> "1.2K", "1500000" -> "1.5M" — good for KPI cards with large counts
export function formatCompactNumber(number) {
  if (number === null || number === undefined || isNaN(number)) return "0";
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(number);
}

// "3200000" -> "3.2 MB"
export function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined || isNaN(bytes)) return "—";
  if (bytes === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);

  return `${i === 0 ? value : value.toFixed(1)} ${units[i]}`;
}

// "John Michael Cruz" -> "JC"
export function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

// Adds "s" (or a custom plural) when count !== 1 — for "3 users selected" etc.
export function pluralize(count, singular, plural = `${singular}s`) {
  return count === 1 ? singular : plural;
}

export function truncateText(text, maxLength = 60, suffix = "…") {
  if (!text) return "";
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + suffix;
}

// True for null/undefined, "", [], {} — handy for conditionally showing "—"
export function isEmpty(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

// Groups an array of objects by a key or key-selector function.
// groupBy(users, "status") -> { active: [...], suspended: [...] }
export function groupBy(list, keyOrFn) {
  const getKey = typeof keyOrFn === "function" ? keyOrFn : (item) => item[keyOrFn];
  return list.reduce((acc, item) => {
    const key = getKey(item);
    (acc[key] ||= []).push(item);
    return acc;
  }, {});
}

// Standard debounce — e.g. wrap a search-input onChange before it fires a
// router.get() so every keystroke doesn't trigger a new request.
export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// Standard throttle — for scroll/resize handlers
export function throttle(fn, limit = 300) {
  let waiting = false;
  return (...args) => {
    if (waiting) return;
    fn(...args);
    waiting = true;
    setTimeout(() => (waiting = false), limit);
  };
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Copies text to the clipboard and surfaces a toast either way.
// Falls back gracefully in non-secure contexts where the Clipboard API is unavailable.
export async function copyToClipboard(text, successMessage = "Copied to clipboard") {
  try {
    await navigator.clipboard.writeText(text);
    flashModal.toast(successMessage);
    return true;
  } catch (err) {
    flashModal.toast("Couldn't copy to clipboard", "error");
    return false;
  }
}

// Builds a query-string-safe object by dropping empty/undefined values —
// useful before passing filters into router.get(url, params).
export function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => !isEmpty(v))
  );
}

const baseCustomClass = {
  popup: "rounded-[2rem] font-sans border border-slate-100 shadow-2xl p-6",
  title: "text-md font-black text-slate-900 uppercase tracking-wider pt-4",
  confirmButton: "text-xs font-black uppercase tracking-widest px-6 py-3 rounded-xl mx-2",
  cancelButton: "text-xs font-black uppercase tracking-widest px-6 py-3 rounded-xl mx-2",
};

export const flashModal = {
  toast: (message, type = "success") => {
    Swal.fire({
      toast: true,
      position: "bottom-end",
      icon: type,
      title: message || "Action completed successfully",
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
    });
  },

  alert: ({ title = "Action Denied", message, iconComponent }) => {
    Swal.fire({
      title: title,
      html: `
        <div class="flex flex-col items-center gap-4">
          ${
            iconComponent
              ? `
            <div class="p-3 bg-amber-50 text-amber-600 rounded-2xl border border-amber-100/50 shadow-inner">
              ${renderToString(iconComponent)}
            </div>
          `
              : ""
          }
          <p class="text-xs font-semibold text-slate-500 leading-relaxed px-4 text-center">
            ${message}
          </p>
        </div>
      `,
      icon: undefined,
      confirmButtonColor: "#0f172a",
      confirmButtonText: "OKAY",
      customClass: {
        popup: baseCustomClass.popup,
        title: baseCustomClass.title,
        confirmButton: baseCustomClass.confirmButton,
      },
    });
  },

  confirmDelete: ({
    identifier,
    routeName,
    title = "Delete Item?",
    description = "This action cannot be undone.",
    confirmIcon,
    errorIcon,
    confirmText = "YES, DELETE",
  }) => {
    Swal.fire({
      title: title,
      html: `
        <div class="flex flex-col items-center gap-4">
          <div class="p-3 bg-rose-50 text-rose-600 rounded-2xl border border-rose-100/50 shadow-inner">
            ${renderToString(confirmIcon)}
          </div>
          <p class="text-xs font-semibold text-slate-500 leading-relaxed px-4 text-center">
            ${description}
          </p>
        </div>
      `,
      icon: undefined,
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#0f172a",
      confirmButtonText: confirmText.toUpperCase(),
      cancelButtonText: "CANCEL",
      customClass: baseCustomClass,
      allowOutsideClick: () => !Swal.isLoading(),
      showLoaderOnConfirm: true,
      preConfirm: () => {
        return new Promise((resolve) => {
          router.delete(route(routeName, identifier), {
            onSuccess: (page) => resolve({ success: true, message: page.props.flash?.success }),
            onError: (errors) =>
              resolve({ success: false, message: Object.values(errors)[0] || "Termination failed." }),
          });
        });
      },
    }).then((result) => {
      if (!result.isConfirmed) return;
      const { success, message } = result.value;

      if (success) {
        flashModal.toast(message || "Deleted successfully");
      } else {
        flashModal.alert({ title: "Action Denied", message, iconComponent: errorIcon });
      }
    });
  },

  confirmAction: ({
    identifier,
    routeName,
    method = "post",
    data = {},
    title = "Are you sure?",
    description,
    confirmIcon,
    confirmText = "CONFIRM",
    accentColor = "#0f172a",
  }) => {
    Swal.fire({
      title: title,
      html: `
        <div class="flex flex-col items-center gap-4">
          <div class="p-3 bg-slate-50 text-slate-600 rounded-2xl border border-slate-100 shadow-inner">
            ${renderToString(confirmIcon)}
          </div>
          <p class="text-xs font-semibold text-slate-500 leading-relaxed px-4 text-center">
            ${description}
          </p>
        </div>
      `,
      icon: undefined,
      showCancelButton: true,
      confirmButtonColor: accentColor,
      cancelButtonColor: "#64748b",
      confirmButtonText: confirmText.toUpperCase(),
      cancelButtonText: "DISMISS",
      customClass: baseCustomClass,
      allowOutsideClick: () => !Swal.isLoading(),
      showLoaderOnConfirm: true,
      preConfirm: () => {
        return new Promise((resolve) => {
          router[method.toLowerCase()](route(routeName, identifier), data, {
            onSuccess: (page) => resolve({ success: true, message: page.props.flash?.success }),
            onError: (errors) =>
              resolve({ success: false, message: Object.values(errors)[0] || "Action failed." }),
          });
        });
      },
    }).then((result) => {
      if (!result.isConfirmed) return;
      const { success, message } = result.value;

      if (success) {
        flashModal.toast(message || "Action executed successfully");
      } else {
        flashModal.alert({ title: "Execution Error", message });
      }
    });
  },

  confirmBulkAction: ({
    ids = [],
    routeName,
    method = "patch",
    data = {},
    title = "Are you sure?",
    description,
    confirmIcon,
    confirmText = "CONFIRM",
    accentColor = "#0f172a",
    onSuccess,
  }) => {
    if (!ids.length) return;

    const count = ids.length;
    const resolvedDescription =
      description || `This will affect ${count} ${pluralize(count, "user")}.`;

    Swal.fire({
      title: title,
      html: `
        <div class="flex flex-col items-center gap-4">
          <div class="p-3 bg-slate-50 text-slate-600 rounded-2xl border border-slate-100 shadow-inner">
            ${renderToString(confirmIcon)}
          </div>
          <p class="text-xs font-semibold text-slate-500 leading-relaxed px-4 text-center">
            ${resolvedDescription}
          </p>
        </div>
      `,
      icon: undefined,
      showCancelButton: true,
      confirmButtonColor: accentColor,
      cancelButtonColor: "#64748b",
      confirmButtonText: confirmText.toUpperCase(),
      cancelButtonText: "DISMISS",
      customClass: baseCustomClass,
      allowOutsideClick: () => !Swal.isLoading(),
      showLoaderOnConfirm: true,
    preConfirm: () => {
  return new Promise((resolve) => {
    const payload = { ids, ...data };
    const onDone = {
      onSuccess: (page) => resolve({ success: true, message: page.props.flash?.success }),
      onError: (errors) =>
        resolve({ success: false, message: Object.values(errors)[0] || "Bulk action failed." }),
    };

    if (method.toLowerCase() === "delete") {
      // router.delete only accepts (url, options) — data must be nested
      router.delete(route(routeName), {
        data: payload,
        preserveScroll: true,
        preserveState: true,
        only: ["users"],
        ...onDone,
      });
    } else {
      router[method.toLowerCase()](route(routeName), payload, {
        preserveScroll: true,
        preserveState: true,
        only: ["users"],
        ...onDone,
      });
    }
  });
},
    }).then((result) => {
      if (!result.isConfirmed) return;
      const { success, message } = result.value;

      if (success) {
        flashModal.toast(message || "Action completed successfully");
        onSuccess?.();
      } else {
        flashModal.alert({ title: "Execution Error", message });
      }
    });
  },
};