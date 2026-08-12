import React, { useEffect, useId, useRef, useState } from "react";
import { useForm } from "@inertiajs/react";
import {
  UserCog,
  Mail,
  KeyRound,
  ChevronDown,
  X,
  Loader2,
  CircleCheck,
  ShieldCheck,
  ClipboardEdit,
  Truck,
  ScanBarcode,
  Eye,
  AlertCircle,
} from "lucide-react";

// ---- Role options -------------------------------------------------------
// In normal use, `roles` is passed in from the parent, mapped from the
// backend's `roles` table: [{ value: roleId, label: roleName, icon }].
// This fallback only renders if no `roles` prop is supplied at all (e.g.
// while dropping this component into a page in isolation for a preview).
const DEFAULT_ROLES = [
  { value: "owner", label: "Owner / Full Access", icon: ShieldCheck },
  { value: "manager", label: "Store Manager", icon: UserCog },
  { value: "inventory", label: "Inventory Clerk", icon: ClipboardEdit },
  { value: "procurement", label: "Procurement Officer", icon: Truck },
  { value: "cashier", label: "Cashier", icon: ScanBarcode },
  { value: "viewer", label: "Read-only Viewer", icon: Eye },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CreateUserModal({
  open = true,
  onClose = () => {},
  onCreated = () => {}, // called after a successful create, e.g. to refresh the users table
  roles,
  // Inertia endpoint this form posts to. Adjust to match your route.
  submitUrl = "/admin/users",
}) {
  const roleList = roles && roles.length ? roles : DEFAULT_ROLES;

  // --- Inertia form state: owns email/role, submission, and server errors ---
  const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
    email: "",
    role: "",
  });

  const [touchedEmail, setTouchedEmail] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [justSucceeded, setJustSucceeded] = useState(false);

  const emailRef = useRef(null);
  const dialogRef = useRef(null);
  const roleBtnRef = useRef(null);
  const roleMenuRef = useRef(null);
  const titleId = useId();

  const emailValid = EMAIL_RE.test(data.email.trim());
  const showEmailError = touchedEmail && data.email.length > 0 && !emailValid;
  const canSubmit = emailValid && !!data.role && !processing;
  const selectedRole = roleList.find((r) => r.value === data.role);

  // Reset all local + form state back to blank whenever the modal is
  // (re)opened, so a previous submission doesn't linger behind the scenes.
  useEffect(() => {
    if (open) {
      reset();
      clearErrors();
      setTouchedEmail(false);
      setRoleOpen(false);
      setJustSucceeded(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Autofocus the first field the instant the modal mounts.
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => emailRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [open]);

  // Escape-to-close (unless mid-submit) + basic focus containment.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !processing) onClose();
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose, processing]);

  // Close the role dropdown on an outside click.
  useEffect(() => {
    if (!roleOpen) return;
    const onClick = (e) => {
      if (
        roleMenuRef.current &&
        !roleMenuRef.current.contains(e.target) &&
        roleBtnRef.current &&
        !roleBtnRef.current.contains(e.target)
      ) {
        setRoleOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [roleOpen]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    post(submitUrl, {
      preserveScroll: true,
      onSuccess: () => {
        setJustSucceeded(true);
        onCreated();
        // Let the "Created" state show briefly, then close.
        setTimeout(() => {
          onClose();
        }, 900);
      },
    });
  };

  const serverError =
    errors.email && !EMAIL_RE.test(data.email.trim())
      ? null // field-level hint below the input already covers this case
      : errors.email || errors.role || errors.message;

  return (
    <div className="cum-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

        .cum-root {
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

        .cum-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(10, 11, 12, 0.6);
          backdrop-filter: blur(2px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          z-index: 100;
          animation: cum-fade 0.15s ease;
        }
        @keyframes cum-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes cum-rise {
          from { opacity: 0; transform: translateY(10px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .cum-backdrop, .cum-dialog, .cum-role-menu { animation: none !important; }
        }

        .cum-dialog {
          width: 100%;
          max-width: 420px;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 10px;
          color: var(--text);
          box-shadow: 0 24px 60px rgba(0,0,0,0.5);
          animation: cum-rise 0.18s ease;
          box-sizing: border-box;
        }

        .cum-header {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 18px 18px 16px;
          border-bottom: 1px solid var(--border);
        }
        .cum-header-mark {
          width: 34px;
          height: 34px;
          border-radius: 6px;
          background: var(--surface-raised);
          border: 1px solid var(--amber-dim);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .cum-header-text { overflow: hidden; }
        .cum-title {
          font-family: 'Oswald', sans-serif;
          font-weight: 600;
          font-size: 15px;
          letter-spacing: 0.03em;
          text-transform: uppercase;
          color: var(--text);
          line-height: 1.2;
        }
        .cum-subtitle {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          color: var(--amber);
          letter-spacing: 0.04em;
        }
        .cum-close {
          margin-left: auto;
          width: 30px;
          height: 30px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text-muted);
          cursor: pointer;
          flex-shrink: 0;
        }
        .cum-close:hover:not(:disabled) { color: var(--text); border-color: var(--amber-dim); }
        .cum-close:disabled { opacity: 0.4; cursor: not-allowed; }

        .cum-body { padding: 18px; display: flex; flex-direction: column; gap: 16px; }

        .cum-field { display: flex; flex-direction: column; gap: 6px; position: relative; }
        .cum-label {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--text-muted);
        }

        .cum-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .cum-input-icon {
          position: absolute;
          left: 11px;
          color: var(--text-muted);
          pointer-events: none;
        }
        .cum-input {
          width: 100%;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 7px;
          color: var(--text);
          font-size: 13.5px;
          font-family: 'Inter', sans-serif;
          padding: 10px 12px 10px 36px;
          box-sizing: border-box;
          transition: border-color 0.12s ease, box-shadow 0.12s ease;
        }
        .cum-input::placeholder { color: var(--text-muted); opacity: 0.7; }
        .cum-input:focus {
          outline: none;
          border-color: var(--amber-dim);
          box-shadow: 0 0 0 3px rgba(226, 163, 54, 0.15);
        }
        .cum-input.invalid { border-color: var(--rust); }
        .cum-input.invalid:focus { box-shadow: 0 0 0 3px rgba(196, 85, 44, 0.18); }
        .cum-input.valid { border-color: #4d7a5f; }

        .cum-hint {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11.5px;
          color: var(--rust);
          min-height: 15px;
        }

        /* Custom role select, built on a native <select> for a11y, with a
           styled button overlay so it matches the sidebar's visual language. */
        .cum-select-btn {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 9px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 7px;
          color: var(--text);
          font-size: 13.5px;
          font-family: 'Inter', sans-serif;
          padding: 10px 12px;
          cursor: pointer;
          box-sizing: border-box;
          text-align: left;
        }
        .cum-select-btn:focus-visible,
        .cum-input:focus-visible {
          outline: 2px solid var(--amber);
          outline-offset: 1px;
        }
        .cum-select-btn.open,
        .cum-select-btn:hover { border-color: var(--amber-dim); }
        .cum-select-icon { flex-shrink: 0; color: var(--amber); }
        .cum-select-placeholder { color: var(--text-muted); flex: 1; }
        .cum-select-value { flex: 1; }
        .cum-select-chevron { color: var(--text-muted); transition: transform 0.15s ease; flex-shrink: 0; }
        .cum-select-chevron.open { transform: rotate(180deg); }

        .cum-role-menu {
          position: absolute;
          top: calc(100% + 6px);
          left: 0;
          right: 0;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 8px;
          box-shadow: 0 12px 28px rgba(0,0,0,0.45);
          padding: 6px;
          z-index: 10;
          max-height: 240px;
          overflow-y: auto;
          animation: cum-rise 0.12s ease;
        }
        .cum-role-option {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 8px 9px;
          border: none;
          background: transparent;
          border-radius: 6px;
          color: var(--text);
          font-size: 13px;
          cursor: pointer;
          text-align: left;
        }
        .cum-role-option:hover,
        .cum-role-option.focused { background: var(--surface); }
        .cum-role-option.selected { color: var(--amber); }
        .cum-role-option svg:first-child { flex-shrink: 0; color: var(--text-muted); }
        .cum-role-option.selected svg:first-child { color: var(--amber); }

        .cum-server-error {
          display: flex;
          align-items: center;
          gap: 7px;
          background: rgba(196, 85, 44, 0.1);
          border: 1px solid rgba(196, 85, 44, 0.35);
          color: #e79274;
          font-size: 12px;
          padding: 8px 10px;
          border-radius: 6px;
        }

        .cum-footer {
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          padding: 14px 18px 18px;
        }
        .cum-btn {
          font-family: 'Inter', sans-serif;
          font-size: 13px;
          font-weight: 600;
          border-radius: 7px;
          padding: 9px 16px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 7px;
          box-sizing: border-box;
        }
        .cum-btn-cancel {
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text-muted);
        }
        .cum-btn-cancel:hover:not(:disabled) { color: var(--text); border-color: var(--amber-dim); }
        .cum-btn-create {
          background: var(--amber);
          border: 1px solid var(--amber);
          color: #17191b;
          min-width: 118px;
          justify-content: center;
        }
        .cum-btn-create:hover:not(:disabled) { background: #eeb454; }
        .cum-btn-create:disabled {
          background: var(--surface-raised);
          border-color: var(--border);
          color: var(--text-muted);
          cursor: not-allowed;
        }
        .cum-btn:disabled { cursor: not-allowed; }
        .cum-spin { animation: cum-spin 0.7s linear infinite; }
        @keyframes cum-spin { to { transform: rotate(360deg); } }
      `}</style>

      <div
        className="cum-backdrop"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !processing) onClose();
        }}
      >
        <div
          className="cum-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          ref={dialogRef}
        >
          <div className="cum-header">
            <div className="cum-header-mark">
              <UserCog size={17} color="#e2a336" />
            </div>
            <div className="cum-header-text">
              <div className="cum-title" id={titleId}>
                New User
              </div>
              <div className="cum-subtitle">USER &amp; ACCESS / NEW ACCOUNT</div>
            </div>
            <button
              className="cum-close"
              onClick={onClose}
              disabled={processing}
              aria-label="Close"
              type="button"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="cum-body">
              {serverError && (
                <div className="cum-server-error">
                  <AlertCircle size={14} />
                  <span>{serverError}</span>
                </div>
              )}

              <div className="cum-field">
                <label className="cum-label" htmlFor="cum-email">
                  Email address
                </label>
                <div className="cum-input-wrap">
                  <Mail size={15} className="cum-input-icon" />
                  <input
                    ref={emailRef}
                    id="cum-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="name@sixgearmoto.com"
                    className={`cum-input ${showEmailError || errors.email ? "invalid" : ""} ${
                      touchedEmail && emailValid && !errors.email ? "valid" : ""
                    }`}
                    value={data.email}
                    onChange={(e) => setData("email", e.target.value)}
                    onBlur={() => setTouchedEmail(true)}
                    aria-invalid={showEmailError || !!errors.email}
                    aria-describedby="cum-email-hint"
                    disabled={processing}
                  />
                </div>
                <div className="cum-hint" id="cum-email-hint">
                  {showEmailError && (
                    <>
                      <AlertCircle size={12} />
                      <span>Enter a valid email, like name@example.com</span>
                    </>
                  )}
                  {!showEmailError && errors.email && (
                    <>
                      <AlertCircle size={12} />
                      <span>{errors.email}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="cum-field">
                <label className="cum-label" id="cum-role-label">
                  Assign role
                </label>
                <button
                  type="button"
                  ref={roleBtnRef}
                  className={`cum-select-btn ${roleOpen ? "open" : ""}`}
                  aria-haspopup="listbox"
                  aria-expanded={roleOpen}
                  aria-labelledby="cum-role-label"
                  onClick={() => setRoleOpen((v) => !v)}
                  disabled={processing}
                >
                  <KeyRound size={15} className="cum-select-icon" />
                  {selectedRole ? (
                    <span className="cum-select-value">{selectedRole.label}</span>
                  ) : (
                    <span className="cum-select-placeholder">Choose a role&hellip;</span>
                  )}
                  <ChevronDown
                    size={15}
                    className={`cum-select-chevron ${roleOpen ? "open" : ""}`}
                  />
                </button>

                {roleOpen && (
                  <ul
                    className="cum-role-menu"
                    role="listbox"
                    aria-labelledby="cum-role-label"
                    ref={roleMenuRef}
                    style={{ listStyle: "none", margin: 0 }}
                  >
                    {roleList.map((r) => {
                      const RoleIcon = r.icon;
                      const isSelected = r.value === data.role;
                      return (
                        <li key={r.value} role="none">
                          <button
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            className={`cum-role-option ${isSelected ? "selected" : ""}`}
                            onClick={() => {
                              setData("role", r.value);
                              setRoleOpen(false);
                            }}
                          >
                            <RoleIcon size={14} />
                            <span>{r.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {errors.role && (
                  <div className="cum-hint">
                    <AlertCircle size={12} />
                    <span>{errors.role}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="cum-footer">
              <button
                type="button"
                className="cum-btn cum-btn-cancel"
                onClick={onClose}
                disabled={processing}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cum-btn cum-btn-create"
                disabled={!canSubmit}
              >
                {processing ? (
                  <>
                    <Loader2 size={14} className="cum-spin" />
                    Creating&hellip;
                  </>
                ) : justSucceeded ? (
                  <>
                    <CircleCheck size={14} />
                    Created
                  </>
                ) : (
                  "Create user"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}