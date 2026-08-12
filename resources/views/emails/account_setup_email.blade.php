<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{ config('app.name') }} — Set Your Password</title>
</head>
<body style="margin:0; padding:0; background-color:#f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5; padding:32px 16px;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px; background-color:#ffffff; border-radius:10px; overflow:hidden; border:1px solid #e4e4e7;">

        <!-- Header -->
        <tr>
          <td style="background-color:#17191b; padding:24px 32px;">
            <span style="color:#e2a336; font-size:13px; font-weight:700; letter-spacing:0.04em; text-transform:uppercase;">
              {{ config('app.name') }}
            </span>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:32px;">
            <h1 style="margin:0 0 16px; font-size:20px; color:#18181b;">
              Welcome, {{ $user->first_name }}
            </h1>

            <p style="margin:0 0 20px; font-size:14px; line-height:1.6; color:#3f3f46;">
              An account has been created for you. Before you can sign in, you'll need to set your password.
            </p>

            <!-- Button -->
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
              <tr>
                <td style="border-radius:6px; background-color:#e2a336;">
                  <a href="{{ $setupUrl }}"
                     style="display:inline-block; padding:12px 28px; font-size:14px; font-weight:600; color:#17191b; text-decoration:none;">
                    Set Your Password
                  </a>
                </td>
              </tr>
            </table>

            <p style="margin:0 0 24px; font-size:13px; line-height:1.6; color:#71717a;">
              This link will expire in
              {{ config('auth.passwords.'.config('auth.defaults.passwords').'.expire', 60) }}
              minutes. If you didn't expect this account, you can safely ignore this email —
              no changes will be made until the link above is used.
            </p>

            <!-- Reminder: profile info is placeholder/random until the user updates it -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                   style="background-color:#fdf6e9; border:1px solid #f0dfb3; border-radius:8px; margin:0 0 24px;">
              <tr>
                <td style="padding:14px 16px;">
                  <p style="margin:0 0 4px; font-size:12.5px; font-weight:700; color:#8a6416; text-transform:uppercase; letter-spacing:0.03em;">
                    Please update your profile
                  </p>
                  <p style="margin:0; font-size:13px; line-height:1.55; color:#5c4a1f;">
                    Your name, middle name, and phone number were auto-generated as
                    placeholders when this account was created — they're not real values.
                    Once you sign in, please go to your profile and update them with your
                    actual information.
                  </p>
                </td>
              </tr>
            </table>

            <p style="margin:0; font-size:14px; color:#3f3f46;">
              Thanks,<br>{{ config('app.name') }}
            </p>
          </td>
        </tr>

        <!-- Subcopy -->
        <tr>
          <td style="padding:20px 32px; border-top:1px solid #e4e4e7; background-color:#fafafa;">
            <p style="margin:0; font-size:11.5px; line-height:1.6; color:#a1a1aa; word-break:break-all;">
              If you're having trouble clicking the "Set Your Password" button, copy and paste
              the URL below into your web browser:<br>
              <a href="{{ $setupUrl }}" style="color:#71717a;">{{ $setupUrl }}</a>
            </p>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>
</body>
</html>