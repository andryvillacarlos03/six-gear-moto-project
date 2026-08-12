<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Your Password</title>
</head>
<body style="margin:0; padding:0; background-color:#f4f4f5; font-family:Arial, Helvetica, sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5; padding:32px 0;">
        <tr>
            <td align="center">
                <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background-color:#ffffff; border-radius:8px; overflow:hidden;">
                    <tr>
                        <td style="padding:32px 32px 8px 32px;">
                            <h1 style="margin:0; font-size:18px; color:#0f172a;">Reset Your Password</h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:8px 32px 0 32px; font-size:14px; line-height:22px; color:#3f3f46;">
                            <p style="margin:0 0 16px 0;">Hi {{ $name }},</p>
                            <p style="margin:0 0 16px 0;">
                                An administrator has initiated a password reset for your account.
                                Click the button below to choose a new password.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:8px 32px;">
                            <table role="presentation" cellpadding="0" cellspacing="0">
                                <tr>
                                    <td style="border-radius:6px; background-color:#0f172a;">
                                        <a href="{{ $resetUrl }}"
                                           style="display:inline-block; padding:12px 24px; font-size:14px; color:#ffffff; text-decoration:none; font-weight:bold;">
                                            Reset Password
                                        </a>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 32px 0 32px; font-size:13px; line-height:20px; color:#71717a;">
                            <p style="margin:0 0 8px 0;">
                                If you weren't expecting this, no action is needed — your current password will stay unchanged.
                            </p>
                            <p style="margin:0;">
                                This link will expire in {{ config('auth.passwords.' . config('auth.defaults.passwords') . '.expire') }} minutes.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:24px 32px 32px 32px; font-size:13px; color:#a1a1aa; border-top:1px solid #f0f0f0; margin-top:16px;">
                            {{ config('app.name') }}
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>