import { Link, useForm, usePage } from '@inertiajs/react';
import { Transition } from '@headlessui/react';
import { User, Mail, Phone, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}) {
    const user = usePage().props.auth.user;

    const { data, setData, patch, errors, processing, recentlySuccessful } =
        useForm({
            first_name: user.first_name ?? '',
            middle_name: user.middle_name ?? '',
            last_name: user.last_name ?? '',
            phone_number: user.phone_number ?? '',
            email: user.email ?? '',
        });

    const submit = (e) => {
        e.preventDefault();

        patch(route('profile.update'));
    };

    return (
        <section className={className}>
            <header className="prf-section-header">
                <User size={16} />
                <div>
                    <h2 className="prf-section-title">Profile information</h2>
                    <p className="prf-section-desc">
                        Update your name, phone number, and email address.
                    </p>
                </div>
            </header>

            <form onSubmit={submit} className="prf-form">
                <div className="prf-field-row">
                    <div className="prf-field">
                        <label className="prf-label" htmlFor="first_name">
                            First name
                        </label>
                        <input
                            id="first_name"
                            className="prf-input"
                            value={data.first_name}
                            onChange={(e) => setData('first_name', e.target.value)}
                            required
                            autoFocus
                            autoComplete="given-name"
                        />
                        {errors.first_name && (
                            <p className="prf-error">{errors.first_name}</p>
                        )}
                    </div>

                    <div className="prf-field">
                        <label className="prf-label" htmlFor="middle_name">
                            Middle name
                            <span className="prf-optional">optional</span>
                        </label>
                        <input
                            id="middle_name"
                            className="prf-input"
                            value={data.middle_name}
                            onChange={(e) => setData('middle_name', e.target.value)}
                            autoComplete="additional-name"
                        />
                        {errors.middle_name && (
                            <p className="prf-error">{errors.middle_name}</p>
                        )}
                    </div>

                    <div className="prf-field">
                        <label className="prf-label" htmlFor="last_name">
                            Last name
                        </label>
                        <input
                            id="last_name"
                            className="prf-input"
                            value={data.last_name}
                            onChange={(e) => setData('last_name', e.target.value)}
                            required
                            autoComplete="family-name"
                        />
                        {errors.last_name && (
                            <p className="prf-error">{errors.last_name}</p>
                        )}
                    </div>
                </div>

                <div className="prf-field-row prf-field-row-2">
                    <div className="prf-field">
                        <label className="prf-label" htmlFor="phone_number">
                            Phone number
                        </label>
                        <div className="prf-input-icon">
                            <Phone size={14} />
                            <input
                                id="phone_number"
                                className="prf-input"
                                inputMode="numeric"
                                maxLength={11}
                                placeholder="09xxxxxxxxx"
                                value={data.phone_number}
                                onChange={(e) =>
                                    setData(
                                        'phone_number',
                                        e.target.value.replace(/\D/g, '').slice(0, 11)
                                    )
                                }
                                required
                                autoComplete="tel"
                            />
                        </div>
                        {errors.phone_number && (
                            <p className="prf-error">{errors.phone_number}</p>
                        )}
                    </div>

                    <div className="prf-field">
                        <label className="prf-label" htmlFor="email">
                            Email
                        </label>
                        <div className="prf-input-icon">
                            <Mail size={14} />
                            <input
                                id="email"
                                type="email"
                                className="prf-input"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                required
                                autoComplete="username"
                            />
                        </div>
                        {errors.email && (
                            <p className="prf-error">{errors.email}</p>
                        )}
                    </div>
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div className="prf-verify-banner">
                        <AlertTriangle size={14} />
                        <span>
                            Your email address is unverified.{' '}
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="prf-inline-link"
                            >
                                Click here to re-send the verification email.
                            </Link>
                            {status === 'verification-link-sent' && (
                                <span className="prf-verify-sent">
                                    A new verification link has been sent to
                                    your email address.
                                </span>
                            )}
                        </span>
                    </div>
                )}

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