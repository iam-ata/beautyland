<?php

declare(strict_types=1);

namespace App\Services\Sms;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

final class MelipayamakDriver implements SmsProviderInterface
{
    public function __construct(
        private readonly string $username,
        private readonly string $password,
        private readonly string $from,
    ) {
    }

    public function send(string $mobile, string $message, ?string $otpCodeForTestTrap = null): bool
    {
        if ($this->username === '' || $this->password === '') {
            Log::warning('Melipayamak credentials are not configured.');

            return false;
        }

        $response = Http::connectTimeout(3)
            ->timeout(8)
            ->retry(2, 200, throw: false)
            ->post('https://rest.payamak-panel.com/api/SendSMS/SendSMS', [
                'username' => $this->username,
                'password' => $this->password,
                'to' => $mobile,
                'from' => $this->from,
                'text' => $message,
                'isFlash' => false,
            ]);

        return $response->successful();
    }
}
