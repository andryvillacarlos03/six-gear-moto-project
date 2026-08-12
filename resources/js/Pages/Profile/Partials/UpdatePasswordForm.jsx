import { Transition } from '@headlessui/react';
import { useForm } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { Lock, Eye, EyeOff, CheckCircle2 } from 'lucide-react';

export default function UpdatePasswordForm({ className = '' }) {
    const passwordInput = useRef();
    const currentPasswordInput = useRef();

    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current.focus();
                }
            },
        });
    };

    return (
        <section className={className}>
            <header className="prf-section-header">
                <Lock size={16} />
                <div>
                    <h2 className="prf-section-title">Update password</h2>
                    <p className="prf-section-desc">
                        Ensure your account is using a long, random password to
                        stay secure.
                    </p>
                </div>
            </header>

            <form onSubmit={updatePassword} className="prf-form">
                <div className="prf-field">
                    <label className="prf-label" htmlFor="current_password">
                        Current password
                    </label>
                    <div className="prf-password-field">
                        <input
                            id="current_password"
                            ref={currentPasswordInput}
                            value={data.current_password}
                            onChange={(e) =>
                                setData('current_password', e.target.value)
                            }
                            type={showCurrent ? 'text' : 'password'}
                            className="prf-input"
                            autoComplete="current-password"
                        />
                        <button
                            type="button"
                            className="prf-password-toggle"
                            onClick={() => setShowCurrent((v) => !v)}
                            tabIndex={-1}
                        >
                            {showCurrent ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                    </div>
                    {errors.current_password && (
                        <p className="prf-error">{errors.current_password}</p>
                    )}
                </div>

                <div className="prf-field-row prf-field-row-2">
                    <div className="prf-field">
                        <label className="prf-label" htmlFor="password">
                            New password
                        </label>
                        <div className="prf-password-field">
                            <input
                                id="password"
                                ref={passwordInput}
                                value={data.password}
                                onChange={(e) =>
                                    setData('password', e.target.value)
                                }
                                type={showNew ? 'text' : 'password'}
                                className="prf-input"
                                autoComplete="new-password"
                            />
                            <button
                                type="button"
                                className="prf-password-toggle"
                                onClick={() => setShowNew((v) => !v)}
                                tabIndex={-1}
                            >
                                {showNew ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="prf-error">{errors.password}</p>
                        )}
                    </div>

                    <div className="prf-field">
                        <label
                            className="prf-label"
                            htmlFor="password_confirmation"
                        >
                            Confirm password
                        </label>
                        <div className="prf-password-field">
                            <input
                                id="password_confirmation"
                                value={data.password_confirmation}
                                onChange={(e) =>
                                    setData(
                                        'password_confirmation',
                                        e.target.value
                                    )
                                }
                                type={showConfirm ? 'text' : 'password'}
                                className="prf-input"
                                autoComplete="new-password"
                            />
                            <button
                                type="button"
                                className="prf-password-toggle"
                                onClick={() => setShowConfirm((v) => !v)}
                                tabIndex={-1}
                            >
                                {showConfirm ? (
                                    <EyeOff size={14} />
                                ) : (
                                    <Eye size={14} />
                                )}
                            </button>
                        </div>
                        {errors.password_confirmation && (
                            <p className="prf-error">
                                {errors.password_confirmation}
                            </p>
                        )}
                    </div>
                </div>

                <div className="prf-actions">
                    <button
                        type="submit"
                        className="prf-btn prf-btn-primary"
                        disabled={processing}
                    >
                        Save
                    </button>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <span className="prf-saved">
                            <CheckCircle2 size={14} /> Saved.
                        </span>
                    </Transition>
                </div>
            </form>
        </section>
    );
}