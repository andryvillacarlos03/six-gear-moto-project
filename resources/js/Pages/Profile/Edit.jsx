import { Head } from '@inertiajs/react';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import AdminLayout from '@/Layouts/AdminLayout';


export default function Edit({ mustVerifyEmail, status }) {
    return (
        <>
            <Head title="Profile" />

            <div className="prf-root">
                <style>{`
                    @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&display=swap');

                    .prf-root {
                        --bg: #17191b;
                        --surface: #1e2224;
                        --surface-raised: #262b2e;
                        --border: #33383b;
                        --text: #eae7e0;
                        --text-muted: #8f979b;
                        --amber: #e2a336;
                        --amber-dim: #6b552a;
                        --rust: #c4552c;
                        --rust-dim: #5c3021;
                        --green: #5dcaa5;
                        font-family: 'Inter', sans-serif;
                        background: var(--bg);
                        color: var(--text);
                        min-height: 100vh;
                        box-sizing: border-box;
                        padding: 28px 32px 60px;
                    }
                    .prf-root * { box-sizing: border-box; }
                    .prf-root .sr-only {
                        position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
                        overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0;
                    }

                    .prf-header { margin-bottom: 22px; }
                    .prf-eyebrow {
                        font-family: 'JetBrains Mono', monospace;
                        font-size: 11px;
                        letter-spacing: 0.06em;
                        color: var(--amber);
                        margin-bottom: 6px;
                    }
                    .prf-title {
                        font-family: 'Oswald', sans-serif;
                        font-weight: 600;
                        font-size: 24px;
                        text-transform: uppercase;
                        letter-spacing: 0.02em;
                    }
                    .prf-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 4px; }

                    .prf-stack { display: flex; flex-direction: column; gap: 18px; max-width: 720px; }

                    .prf-card {
                        background: var(--surface);
                        border: 1px solid var(--border);
                        border-radius: 10px;
                        padding: 22px 24px;
                    }
                    .prf-card-danger { border-color: rgba(196,85,44,0.35); }

                    .prf-section-header {
                        display: flex;
                        align-items: flex-start;
                        gap: 10px;
                        margin-bottom: 18px;
                    }
                    .prf-section-header svg { color: var(--amber); margin-top: 3px; flex-shrink: 0; }
                    .prf-card-danger .prf-section-header svg { color: var(--rust); }
                    .prf-section-title {
                        font-family: 'Oswald', sans-serif;
                        font-weight: 500;
                        font-size: 16px;
                        letter-spacing: 0.01em;
                        margin: 0;
                    }
                    .prf-section-desc { font-size: 12.5px; color: var(--text-muted); margin: 3px 0 0; line-height: 1.5; }

                    .prf-form { display: flex; flex-direction: column; gap: 16px; }

                    .prf-field-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
                    .prf-field-row-2 { grid-template-columns: 1fr 1fr; }
                    @media (max-width: 640px) {
                        .prf-field-row, .prf-field-row-2 { grid-template-columns: 1fr; }
                    }

                    .prf-field { display: flex; flex-direction: column; gap: 6px; }
                    .prf-label {
                        font-size: 12px;
                        font-weight: 500;
                        color: var(--text-muted);
                    }
                    .prf-optional {
                        font-family: 'JetBrains Mono', monospace;
                        font-size: 9.5px;
                        color: var(--text-muted);
                        text-transform: uppercase;
                        letter-spacing: 0.04em;
                        margin-left: 4px;
                        opacity: 0.8;
                    }

                    .prf-input {
                        width: 100%;
                        height: 38px;
                        background: var(--surface-raised);
                        border: 1px solid var(--border);
                        border-radius: 6px;
                        color: var(--text);
                        font-size: 13px;
                        font-family: 'Inter', sans-serif;
                        padding: 0 12px;
                        outline: none;
                    }
                    .prf-input:focus { border-color: var(--amber-dim); }
                    .prf-input::placeholder { color: var(--text-muted); }
                    .prf-input:disabled { opacity: 0.5; cursor: not-allowed; }

                    .prf-input-icon {
                        position: relative;
                        display: flex;
                        align-items: center;
                    }
                    .prf-input-icon svg {
                        position: absolute;
                        left: 12px;
                        color: var(--text-muted);
                        pointer-events: none;
                    }
                    .prf-input-icon .prf-input { padding-left: 34px; }

                    .prf-password-field { position: relative; display: flex; align-items: center; }
                    .prf-password-toggle {
                        position: absolute;
                        right: 10px;
                        background: transparent;
                        border: none;
                        color: var(--text-muted);
                        cursor: pointer;
                        display: flex;
                        padding: 2px;
                    }
                    .prf-password-toggle:hover { color: var(--text); }

                    .prf-error { font-size: 11.5px; color: #e08a63; margin: 0; }

                    .prf-verify-banner {
                        display: flex;
                        align-items: flex-start;
                        gap: 9px;
                        background: rgba(226,163,54,0.08);
                        border: 1px solid rgba(226,163,54,0.22);
                        color: var(--text-muted);
                        border-radius: 8px;
                        padding: 10px 13px;
                        font-size: 12px;
                        line-height: 1.6;
                    }
                    .prf-verify-banner svg { flex-shrink: 0; margin-top: 2px; color: var(--amber); }
                    .prf-inline-link {
                        color: var(--text);
                        text-decoration: underline;
                        text-underline-offset: 2px;
                        background: none;
                        border: none;
                        padding: 0;
                        font-size: 12px;
                        cursor: pointer;
                        font-family: 'Inter', sans-serif;
                    }
                    .prf-inline-link:hover { color: var(--amber); }
                    .prf-verify-sent { display: block; margin-top: 4px; color: var(--green); font-weight: 500; }

                    .prf-actions { display: flex; align-items: center; gap: 14px; margin-top: 4px; }

                    .prf-btn {
                        height: 38px;
                        padding: 0 18px;
                        border-radius: 6px;
                        font-size: 13px;
                        font-weight: 500;
                        font-family: 'Inter', sans-serif;
                        cursor: pointer;
                        border: 1px solid transparent;
                        display: inline-flex;
                        align-items: center;
                        gap: 7px;
                    }
                    .prf-btn:disabled { opacity: 0.6; cursor: not-allowed; }
                    .prf-btn-primary { background: var(--amber); color: #201803; }
                    .prf-btn-primary:hover:not(:disabled) { background: #ecb452; }
                    .prf-btn-danger { background: var(--rust); color: #fff3ec; }
                    .prf-btn-danger:hover:not(:disabled) { background: #d1622f; }
                    .prf-btn-secondary { background: var(--surface-raised); color: var(--text); border-color: var(--border); }
                    .prf-btn-secondary:hover:not(:disabled) { border-color: var(--amber-dim); }

                    .prf-saved {
                        display: inline-flex;
                        align-items: center;
                        gap: 6px;
                        font-size: 12.5px;
                        color: var(--green);
                    }

                    .prf-modal-overlay {
                        position: fixed;
                        inset: 0;
                        background: rgba(23,25,27,0.72);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        z-index: 100;
                        padding: 20px;
                    }
                    .prf-modal {
                        width: 100%;
                        max-width: 440px;
                        background: var(--surface-raised);
                        border: 1px solid var(--border);
                        border-radius: 10px;
                        padding: 24px;
                        box-shadow: 0 20px 50px rgba(0,0,0,0.5);
                    }
                    .prf-modal-title {
                        font-family: 'Oswald', sans-serif;
                        font-weight: 500;
                        font-size: 16px;
                        margin: 0 0 8px;
                    }
                    .prf-modal-desc { font-size: 12.5px; color: var(--text-muted); line-height: 1.6; margin: 0 0 18px; }
                    .prf-modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
                `}</style>

                <div className="prf-header">
                    <div className="prf-eyebrow">ACCOUNT SETTINGS</div>
                    <div className="prf-title">Profile</div>
                    <div className="prf-subtitle">Manage your name, contact details, password, and account security</div>
                </div>

                <div className="prf-stack">
                    <div className="prf-card">
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                        />
                    </div>

                    <div className="prf-card">
                        <UpdatePasswordForm />
                    </div>

                </div>
            </div>
        </>
    );
}

Edit.layout = (page) => <AdminLayout children={page}/>