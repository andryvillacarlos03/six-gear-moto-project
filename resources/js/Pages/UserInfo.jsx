import React from "react";
import { Head, Link } from "@inertiajs/react";
import {
  ArrowLeft,
  Mail,
  Phone,
  BadgeCheck,
  ShieldOff,
  User as UserIcon,
} from "lucide-react";
import AdminLayout from "@/Layouts/AdminLayout";

const STATUS_META = {
  active: { label: "Active", color: "var(--green)", icon: BadgeCheck },
  suspended: { label: "Suspended", color: "var(--rust)", icon: ShieldOff },
};

function getInitials(first, last) {
  const f = (first || "")[0] || "";
  const l = (last || "")[0] || "";
  return (f + l).toUpperCase() || "?";
}

function fullName(user) {
  return [user.first_name, user.middle_name, user.last_name]
    .filter(Boolean)
    .join(" ");
}

export default function UserInfo({ user }) {
  const meta = STATUS_META[user.status] || { label: user.status, color: "var(--text-muted)", icon: UserIcon };
  const StatusIcon = meta.icon;

  const fields = [
    { label: "First Name", value: user.first_name, icon: UserIcon },
    { label: "Middle Name", value: user.middle_name || "—", icon: UserIcon },
    { label: "Last Name", value: user.last_name, icon: UserIcon },
    { label: "Email Address", value: user.email, icon: Mail },
    { label: "Phone Number", value: user.phone_number, icon: Phone },
  ];

  return (
    <div className="ui-root">
      <Head title="User Info"/>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

        .ui-root {
          --bg: #17191b;
          --surface: #1e2224;
          --surface-raised: #262b2e;
          --border: #33383b;
          --text: #eae7e0;
          --text-muted: #8f979b;
          --amber: #e2a336;
          --amber-dim: #6b552a;
          --rust: #c4552c;
          --green: #6a9a5b;
          font-family: 'Inter', sans-serif;
          color: var(--text);
          max-width: 780px;
        }

        button, a { font-family: inherit; }
        *:focus-visible { outline: 2px solid var(--amber); outline-offset: 1px; }

        .ui-back {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: transparent;
          border: none;
          color: var(--text-muted);
          font-size: 12.5px;
          font-weight: 500;
          cursor: pointer;
          padding: 0;
          margin-bottom: 18px;
          text-decoration: none;
        }
        .ui-back:hover { color: var(--text); }

        .ui-header {
          margin-bottom: 22px;
        }

        .ui-identity { display: flex; align-items: center; gap: 16px; }
        .ui-avatar {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: var(--surface-raised);
          border: 1px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'JetBrains Mono', monospace;
          font-size: 19px;
          font-weight: 700;
          color: var(--amber);
          flex-shrink: 0;
        }
        .ui-eyebrow {
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          color: var(--amber);
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .ui-name {
          font-family: 'Oswald', sans-serif;
          font-size: 22px;
          font-weight: 600;
          margin-top: 3px;
        }
        .ui-meta-row {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 8px;
          flex-wrap: wrap;
        }
        .ui-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 600;
        }
        .ui-role-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 10.5px;
          font-weight: 700;
          color: var(--text);
          background: var(--surface-raised);
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 3px 10px 3px 8px;
        }

        .ui-cards { display: flex; flex-direction: column; gap: 16px; }

        .ui-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          overflow: hidden;
        }
        .ui-card-title {
          font-family: 'Oswald', sans-serif;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: var(--text-muted);
          padding: 14px 18px;
          border-bottom: 1px solid var(--border);
          background: var(--surface-raised);
        }

        .ui-field-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0;
        }
        .ui-field {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px 18px;
          border-bottom: 1px solid var(--border);
        }
        .ui-field:nth-last-child(2), .ui-field:last-child { border-bottom: none; }
        .ui-field-icon {
          width: 30px;
          height: 30px;
          border-radius: 7px;
          background: var(--surface-raised);
          border: 1px solid var(--amber-dim);
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--amber);
          flex-shrink: 0;
        }
        .ui-field-label {
          font-size: 10.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          color: var(--text-muted);
        }
        .ui-field-value {
          font-size: 13.5px;
          color: var(--text);
          margin-top: 3px;
          word-break: break-word;
        }

        /* ---- Role card body ---- */
        .ui-role-body { padding: 16px 18px; }
        .ui-role-display {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .ui-role-current-label {
          font-size: 10.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          color: var(--text-muted);
        }
        .ui-role-current-value {
          font-size: 14px;
          font-weight: 600;
          color: var(--text);
          margin-top: 3px;
        }

        @media (max-width: 620px) {
          .ui-field-grid { grid-template-columns: 1fr; }
          .ui-field:nth-last-child(2) { border-bottom: 1px solid var(--border); }
        }
      `}</style>

      <Link href={route("users.index")} className="ui-back">
        <ArrowLeft size={14} />
        Back to all users
      </Link>

      <div className="ui-header">
        <div className="ui-identity">
          <div className="ui-avatar">{getInitials(user.first_name, user.last_name)}</div>
          <div>
            <div className="ui-eyebrow">User Profile</div>
            <div className="ui-name">{fullName(user)}</div>
            <div className="ui-meta-row">
              <span className="ui-status" style={{ color: meta.color }}>
                <StatusIcon size={13} />
                {meta.label}
              </span>
              {user.role_name && (
                <span className="ui-role-pill">
                  <UserIcon size={11} />
                  {user.role_name}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="ui-cards">
        {/* Role & Access */}
        <div className="ui-card">
          <div className="ui-card-title">Role &amp; Access</div>
          <div className="ui-role-body">
            <div className="ui-role-display">
              <div className="ui-field-icon">
                <UserIcon size={14} />
              </div>
              <div>
                <div className="ui-role-current-label">Current Role</div>
                <div className="ui-role-current-value">{user.role_name || "No role assigned"}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Account Details */}
        <div className="ui-card">
          <div className="ui-card-title">Account Details</div>
          <div className="ui-field-grid">
            {fields.map((f) => {
              const Icon = f.icon;
              return (
                <div className="ui-field" key={f.label}>
                  <div className="ui-field-icon">
                    <Icon size={14} />
                  </div>
                  <div>
                    <div className="ui-field-label">{f.label}</div>
                    <div className="ui-field-value">{f.value}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

UserInfo.layout = (page) => <AdminLayout children={page} />;