<?php

declare(strict_types=1);

namespace App\Services\Sms;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

final class KavenegarDriver implements SmsProviderInterface
{
    public function __construct(
        private readonly string $apiKey,
        private readonly string $sender,
    ) {
    }

    public function send(string $mobile, string $message, ?string $otpCodeForTestTrap = null): bool
    {
        if ($this->apiKey === '') {
            Log::warning('Kavenegar API key is not configured.');

            return false;
        }

        $endpoint = sprintf('https://api.kavenegar.com/v1/%s/sms/send.json', $this->apiKey);
        $response = Http::connectTimeout(3)
            ->timeout(8)
            ->retry(2, 200, throw: false)
            ->asForm()
            ->post($endpoint, [
                'receptor' => $mobile,
                'sender' => $this->sender,
                'message' => $message,
            ]);

        return $response->successful();
    }
}
