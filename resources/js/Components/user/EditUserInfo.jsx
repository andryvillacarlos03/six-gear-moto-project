import React, { useState, useEffect, useRef } from "react";
import { router } from "@inertiajs/react";
import { X, ChevronDown, Mail, KeyRound, Loader2 } from "lucide-react";
import { flashModal } from "@/tools/tools";

/**
 * EditUserModal
 *
 * A focused edit form: the user's email is shown for reference but is not
 * editable, and the only field that can actually change is their role.
 *
 * Props:
 *  - open: boolean
 *  - onClose: () => void
 *  - user: { id, name, email, roleValue, roleLabel }
 *  - roles: [{ value, label, icon }]   // same shape UsersList already builds as `modalRoles`
 *  - routeName: string                  // named backend route, e.g. "users.update-role"
 *  - onSaved: () => void                // called after a successful save
 */
export default function EditUserModal({
  open,
  onClose,
  user,
  roles = [],
  routeName = "users.update-role",
  onSaved,
}) {
  const [selectedRole, setSelectedRole] = useState(user?.roleValue ?? "");
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const menuRef = useRef(null);

  // Reset local state whenever a different user is opened for editing.
  useEffect(() => {
    setSelectedRole(user?.roleValue ?? "");
    setRoleMenuOpen(false);
  }, [user?.id]);

  // Close the role dropdown on outside click.
  useEffect(() => {
    if (!roleMenuOpen) return;
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [roleMenuOpen]);

  if (!open || !user) return null;

  const currentRole = roles.find((r) => r.value === selectedRole);
  const RoleIcon = currentRole?.icon || KeyRound;
  const isUnchanged = selectedRole === (user.roleValue ?? "");

  const handleSubmit = () => {
    if (!selectedRole || submitting || isUnchanged) return;
    setSubmitting(true);
    router.patch(
      route(routeName, { user: user.id }),
      { role: selectedRole },
      {
        preserveScroll: true,
        preserveState: true,
        onSuccess: () => {
          setSubmitting(false);
          onSaved?.();
          onClose();
          flashModal?.toast?.("Role updated successfully");
        },
        onError: () => {
          setSubmitting(false);
          flashModal?.toast?.("Couldn't update role. Please try again.");
        },
      }
    );
  };

  return (
    <div className="eum-overlay" onMouseDown={onClose}>
      <div className="eum-modal" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <style>{`
          .eum-overlay {
            position: fixed;
            inset: 0;
            background: rgba(10, 11, 12, 0.6);
            backdrop-filter: blur(2px);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 100;
            padding: 16px;
          }
          .eum-modal {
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
            color: var(--text);
            width: 100%;
            max-width: 380px;
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 12px;
            box-shadow: 0 24px 60px rgba(0,0,0,0.5);
            overflow: visible;
          }
          .eum-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 12px;
            padding: 18px 18px 14px;
            border-bottom: 1px solid var(--border);
          }
          .eum-eyebrow {
            font-family: 'JetBrains Mono', monospace;
            font-size: 10px;
            color: var(--amber);
            letter-spacing: 0.04em;
            text-transform: uppercase;
          }
          .eum-title {
            font-family: 'Oswald', sans-serif;
            font-size: 17px;
            font-weight: 600;
            margin-top: 3px;
          }
          .eum-close {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 28px;
            height: 28px;
            background: transparent;
            border: 1px solid transparent;
            border-radius: 6px;
            color: var(--text-muted);
            cursor: pointer;
            flex-shrink: 0;
          }
          .eum-close:hover { color: var(--text); background: var(--surface-raised); border-color: var(--border); }

          .eum-body { padding: 18px; display: flex; flex-direction: column; gap: 16px; }

          .eum-field-label {
            font-size: 11.5px;
            font-weight: 600;
            color: var(--text-muted);
            text-transform: uppercase;
            letter-spacing: 0.03em;
            margin-bottom: 7px;
            display: block;
          }

          .eum-email-field {
            display: flex;
            align-items: center;
            gap: 9px;
            background: var(--bg);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 0 12px;
          }
          .eum-email-field svg { flex-shrink: 0; opacity: 0.7; color: var(--text-muted); }
          .eum-email-field input {
            flex: 1;
            min-width: 0;
            background: transparent;
            border: none;
            outline: none;
            height: 40px;
            color: var(--text-muted);
            font-size: 13px;
            font-family: inherit;
            cursor: not-allowed;
            text-overflow: ellipsis;
          }
          .eum-locked-tag {
            margin-left: auto;
            font-family: 'JetBrains Mono', monospace;
            font-size: 9.5px;
            font-weight: 700;
            color: var(--text-muted);
            background: var(--surface-raised);
            border: 1px solid var(--border);
            border-radius: 4px;
            padding: 2px 6px;
            text-transform: uppercase;
            letter-spacing: 0.03em;
            flex-shrink: 0;
          }
          .eum-hint {
            margin-top: 6px;
            font-size: 11px;
            line-height: 1.5;
            color: var(--rust);
          }
          .eum-hint code {
            font-family: 'JetBrains Mono', monospace;
            background: var(--surface-raised);
            border-radius: 3px;
            padding: 1px 4px;
          }

          .eum-role-wrap { position: relative; }
          .eum-role-btn {
            width: 100%;
            display: flex;
            align-items: center;
            gap: 9px;
            background: var(--surface-raised);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 10px 12px;
            color: var(--text);
            font-size: 13px;
            font-weight: 500;
            cursor: pointer;
          }
          .eum-role-btn:hover { border-color: var(--amber-dim); }
          .eum-role-btn:focus-visible { outline: 2px solid var(--amber); outline-offset: 1px; }
          .eum-role-btn svg:first-child { color: var(--amber); flex-shrink: 0; }
          .eum-role-btn .eum-chev { margin-left: auto; opacity: 0.6; flex-shrink: 0; }

          .eum-role-panel {
            position: absolute;
            top: calc(100% + 6px);
            left: 0;
            right: 0;
            background: var(--surface-raised);
            border: 1px solid var(--border);
            border-radius: 8px;
            box-shadow: 0 10px 28px rgba(0,0,0,0.45);
            padding: 6px;
            z-index: 10;
            max-height: 220px;
            overflow-y: auto;
          }
          .eum-role-option {
            width: 100%;
            display: flex;
            align-items: center;
            gap: 9px;
            padding: 8px 9px;
            background: transparent;
            border: none;
            border-radius: 6px;
            color: var(--text);
            font-size: 13px;
            cursor: pointer;
            text-align: left;
          }
          .eum-role-option:hover { background: var(--surface); }
          .eum-role-option.active { background: rgba(226, 163, 54, 0.1); color: var(--amber); }
          .eum-role-option svg { flex-shrink: 0; opacity: 0.85; }

          .eum-footer {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 8px;
            padding: 14px 18px 18px;
          }
          .eum-btn {
            display: flex;
            align-items: center;
            gap: 7px;
            border-radius: 7px;
            padding: 9px 15px;
            font-weight: 600;
            font-size: 12.5px;
            cursor: pointer;
            border: 1px solid var(--border);
          }
          .eum-btn-cancel { background: transparent; color: var(--text-muted); }
          .eum-btn-cancel:hover { color: var(--text); border-color: var(--text-muted); }
          .eum-btn-save { background: var(--amber); color: #17191b; border-color: var(--amber); }
          .eum-btn-save:hover:not(:disabled) { background: #eeb454; }
          .eum-btn-save:disabled { opacity: 0.5; cursor: not-allowed; }
          .eum-spin { animation: eum-spin 0.8s linear infinite; }
          @keyframes eum-spin { to { transform: rotate(360deg); } }
        `}</style>

        <div className="eum-header">
          <div>
            <div className="eum-eyebrow">Edit User</div>
            <div className="eum-title">{user.name}</div>
          </div>
          <button className="eum-close" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="eum-body">
          <div>
            <label className="eum-field-label">Email</label>
            <div className="eum-email-field">
              <Mail size={14} />
              <input
                type="email"
                value={user.email || ""}
                placeholder={user.email ? "" : "No email on file"}
                disabled
                readOnly
                aria-label="User email (read-only)"
              />
              <span className="eum-locked-tag">Locked</span>
            </div>
            {!user.email && (
              <div className="eum-hint">
                No email came through for this user — check that the backend is
                including <code>email</code> in the users payload.
              </div>
            )}
          </div>

          <div className="eum-role-wrap" ref={menuRef}>
            <label className="eum-field-label">Role</label>
            <button
              type="button"
              className="eum-role-btn"
              onClick={() => setRoleMenuOpen((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={roleMenuOpen}
            >
              <RoleIcon size={15} />
              {currentRole?.label || "Select a role"}
              <ChevronDown size={14} className="eum-chev" />
            </button>
            {roleMenuOpen && (
              <div className="eum-role-panel" role="listbox">
                {roles.map((r) => {
                  const Icon = r.icon || KeyRound;
                  return (
                    <button
                      key={r.value}
                      type="button"
                      role="option"
                      aria-selected={r.value === selectedRole}
                      className={`eum-role-option ${r.value === selectedRole ? "active" : ""}`}
                      onClick={() => {
                        setSelectedRole(r.value);
                        setRoleMenuOpen(false);
                      }}
                    >
                      <Icon size={14} />
                      {r.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="eum-footer">
          <button className="eum-btn eum-btn-cancel" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button
            className="eum-btn eum-btn-save"
            onClick={handleSubmit}
            disabled={submitting || isUnchanged || !selectedRole}
          >
            {submitting && <Loader2 size={13} className="eum-spin" />}
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
}