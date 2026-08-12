<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PasswordResetMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $resetUrl;

    /**
     * @param  User    $user   The user whose password is being reset.
     * @param  string  $token  Token generated via Password::createToken($user).
     */
    public function __construct(public User $user, public string $token) {
        $this->resetUrl = url(route('password.reset', [
            'token' => $token,
            'email' => $user->email,
        ], false));
    }

    public function envelope(): Envelope {
        return new Envelope(
            subject: 'Reset Your Password',
        );
    }

    public function content(): Content {
        return new Content(
            view: 'emails.password-reset',
            with: [
                'name'     => $this->user->fullName,
                'resetUrl' => $this->resetUrl,
            ],
        );
    }
}