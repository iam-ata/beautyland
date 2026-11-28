<?php

declare(strict_types=1);

namespace App\Services\Webhook;

use App\Exceptions\DomainException;
use App\Models\WebhookDeliveryLog;
use App\Models\WebhookEndpoint;
use Illuminate\Support\Facades\Http;

final class WebhookDispatcher
{
    /**
     * @param  array<string, mixed>  $payload
     */
    public function dispatchEvent(string $event, array $payload): int
    {
        $endpoints = WebhookEndpoint::query()
            ->where('active', true)
            ->get();

        $delivered = 0;
        foreach ($endpoints as $endpoint) {
            if (! in_array($event, $endpoint->events, true) && ! in_array('*', $endpoint->events, true)) {
                continue;
            }

            $this->deliverToEndpoint($endpoint, $event, $payload);
            $delivered++;
        }

        return $delivered;
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public function deliverToEndpoint(WebhookEndpoint $endpoint, string $event, array $payload): WebhookDeliveryLog
    {
        $this->assertSafeExternalWebhookUrl($endpoint->url);

        $bodyPayload = [
            'event' => $event,
            'timestamp' => now()->toAtomString(),
            'data' => $payload,
        ];
        $json = json_encode($bodyPayload, JSON_THROW_ON_ERROR);
        $secret = (string) ($endpoint->secret_token_encrypted ?? '');
        $signature = $secret !== '' ? hash_hmac('sha256', $json, $secret) : '';

        $headers = is_array($endpoint->custom_headers) ? $endpoint->custom_headers : [];
        $headers['X-BeautyLand-Event'] = $event;
        if ($signature !== '') {
            $headers['X-BeautyLand-Signature'] = 'sha256='.$signature;
        }

        $start = hrtime(true);
        $httpStatus = null;
        $snippet = null;
        $status = 'failed';
        $attempts = max(1, min(3, $endpoint->retry_count));

        try {
            $response = Http::connectTimeout(3)
                ->timeout(8)
                ->retry($attempts, 200, throw: false)
                ->withHeaders($headers)
                ->withBody($json, 'application/json')
                ->post($endpoint->url);

            $httpStatus = $response->status();
            $snippet = substr($response->body(), 0, 500);
            $status = $response->successful() ? 'success' : 'failed';
        } catch (\Throwable $e) {
            $snippet = substr($e->getMessage(), 0, 500);
        }

        $durationMs = (int) round((hrtime(true) - $start) / 1_000_000);

        return WebhookDeliveryLog::query()->create([
            'webhook_endpoint_id' => $endpoint->id,
            'event' => $event,
            'target_url' => $endpoint->url,
            'status' => $status,
            'http_status' => $httpStatus,
            'duration_ms' => max(0, $durationMs),
            'request_payload_json' => $json,
            'response_snippet' => $snippet,
            'attempt_count' => $attempts,
        ]);
    }

    public function assertSafeExternalWebhookUrl(string $url): void
    {
        $parsed = parse_url(trim($url));
        if (! is_array($parsed) || ! isset($parsed['scheme'], $parsed['host'])) {
            throw new DomainException(422, 'https://beautyland.ir/probs/invalid-webhook-url', 'Invalid Webhook URL', 'آدرس وب‌هوک نامعتبر است.');
        }

        $scheme = strtolower($parsed['scheme']);
        if (! in_array($scheme, ['http', 'https'], true)) {
            throw new DomainException(422, 'https://beautyland.ir/probs/invalid-webhook-url', 'Invalid Webhook URL', 'فقط پروتکل HTTP/HTTPS برای وب‌هوک مجاز است.');
        }

        $host = strtolower(trim($parsed['host'], '[]'));
        if (in_array($host, ['localhost', 'localhost.localdomain', '0.0.0.0', '::', '::1'], true)
            || str_ends_with($host, '.local')
            || str_ends_with($host, '.internal')) {
            throw new DomainException(422, 'https://beautyland.ir/probs/ssrf-blocked', 'Unsafe Webhook Host', 'ارسال وب‌هوک به آدرس‌های داخلی یا لوکال‌هوشت مسدود است.');
        }

        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            if (filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
                throw new DomainException(422, 'https://beautyland.ir/probs/ssrf-blocked', 'Unsafe Webhook IP', 'آدرس IP خصوصی یا رزروشده برای وب‌هوک مجاز نیست.');
            }

            return;
        }

        $resolved = @gethostbynamel($host);
        if (is_array($resolved)) {
            foreach ($resolved as $ip) {
                if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false) {
                    throw new DomainException(422, 'https://beautyland.ir/probs/ssrf-blocked', 'Unsafe Webhook Resolution', 'دامنه وب‌هوک به IP داخلی اشاره می‌کند.');
                }
            }
        }
    }
}
