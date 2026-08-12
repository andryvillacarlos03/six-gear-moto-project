import { useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { Trash2, AlertTriangle } from 'lucide-react';

export default function DeleteUserForm({ className = '' }) {
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const passwordInput = useRef();

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        password: '',
    });

    const confirmUserDeletion = () => {
        setConfirmingUserDeletion(true);
    };

    const deleteUser = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);

        clearErrors();
        reset();
    };

    useEffect(() => {
        if (!confirmingUserDeletion) return;

        const timer = setTimeout(() => passwordInput.current?.focus(), 0);
        const onKeyDown = (e) => {
            if (e.key === 'Escape') closeModal();
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            clearTimeout(timer);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [confirmingUserDeletion]);

    return (
        <section className={className}>
            <header className="prf-section-header">
                <Trash2 size={16} />
                <div>
                    <h2 className="prf-section-title">Delete account</h2>
                    <p className="prf-section-desc">
                        Once your account is deleted, all of its resources and
                        data will be permanently deleted. Before deleting your
                        account, please download any data or information that
                        you wish to retain.
                    </p>
                </div>
            </header>

            <button
                type="button"
                className="prf-btn prf-btn-danger"
                onClick={confirmUserDeletion}
            >
                <Trash2 size={14} /> Delete account
            </button>

            {confirmingUserDeletion && (
                <div className="prf-modal-overlay" onMouseDown={closeModal}>
                    <div
                        className="prf-modal"
                        onMouseDown={(e) => e.stopPropagation()}
                    >
                        <form onSubmit={deleteUser}>
                            <div className="prf-section-header" style={{ marginBottom: 6 }}>
                                <AlertTriangle size={16} />
                                <div>
                                    <h2 className="prf-modal-title">
                                        Are you sure you want to delete your
                                        account?
                                    </h2>
                                </div>
                            </div>
                            <p className="prf-modal-desc">
                                Once your account is deleted, all of its
                                resources and data will be permanently
                                deleted. Please enter your password to confirm
                                you would like to permanently delete your
                                account.
                            </p>

                            <div className="prf-field">
                                <label className="prf-label sr-only" htmlFor="password">
                                    Password
                                </label>
                                <input
                                    id="password"
                                    type="password"
                                    ref={passwordInput}
                                    value={data.password}
                                    onChange={(e) =>
                                        setData('password', e.target.value)
                                    }
                                    className="prf-input"
                                    placeholder="Password"
                                />
                                {errors.password && (
                                    <p className="prf-error">
                                        {errors.password}
                                    </p>
                                )}
                            </div>

                            <div className="prf-modal-actions">
                                <button
                                    type="button"
                                    className="prf-btn prf-btn-secondary"
                                    onClick={closeModal}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="prf-btn prf-btn-danger"
                                    disabled={processing}
                                >
                                    Delete account
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}