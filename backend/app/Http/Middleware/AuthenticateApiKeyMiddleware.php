<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Models\ApiKey;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Symfony\Component\HttpFoundation\IpUtils;
use Symfony\Component\HttpFoundation\Response;

final class AuthenticateApiKeyMiddleware
{
    public function handle(Request $request, Closure $next, ?string $requiredScope = null): Response
    {
        $rawKey = trim((string) $request->header('X-Api-Key', ''));
        if ($rawKey === '' || strlen($rawKey) < 20) {
            return $this->problem($request, 401, 'https://beautyland.ir/probs/invalid-api-key', 'Invalid API Key', 'کلید API نامعتبر یا ارسال نشده است.');
        }

        $prefix = substr($rawKey, 0, 12);
        $candidate = ApiKey::query()->where('key_prefix', $prefix)->first();
        $expectedHash = hash('sha256', $rawKey);

        if ($candidate === null || ! hash_equals($candidate->key_hash, $expectedHash)) {
            return $this->problem($request, 401, 'https://beautyland.ir/probs/invalid-api-key', 'Invalid API Key', 'کلید API نامعتبر است.');
        }

        if (! $candidate->isUsable()) {
            return $this->problem($request, 401, 'https://beautyland.ir/probs/revoked-api-key', 'API Key Inactive', 'این کلید API منقضی یا لغو شده است.');
        }

        $allowedIps = is_array($candidate->allowed_ips) ? array_values(array_filter($candidate->allowed_ips, 'is_string')) : [];
        if ($allowedIps !== []) {
            $clientIp = (string) ($request->ip() ?? '');
            if ($clientIp === '' || ! IpUtils::checkIp($clientIp, $allowedIps)) {
                return $this->problem($request, 403, 'https://beautyland.ir/probs/ip-not-allowed', 'IP Restricted', 'دسترسی از این آدرس IP مجاز نیست.');
            }
        }

        if ($requiredScope !== null && $requiredScope !== '' && ! $candidate->hasScope($requiredScope)) {
            return $this->problem($request, 403, 'https://beautyland.ir/probs/insufficient-scope', 'Insufficient Scope', 'این کلید مجوز دسترسی به عملیات درخواستی را ندارد.');
        }

        if ($candidate->require_hmac) {
            $hmacFailure = $this->verifyHmac($request, $candidate);
            if ($hmacFailure !== null) {
                return $hmacFailure;
            }
        }

        $limitKey = 'api-key:'.$candidate->id;
        $maxPerMinute = max(1, $candidate->rate_limit_per_minute);
        if (RateLimiter::tooManyAttempts($limitKey, $maxPerMinute)) {
            $retryAfter = max(1, RateLimiter::availableIn($limitKey));

            return $this->problem(
                $request,
                429,
                'https://beautyland.ir/probs/rate-limit-exceeded',
                'Too Many Requests',
                'سقف مجاز درخواست‌های ساعتی/دقیقه‌ای کلید API پر شده است.',
                ['Retry-After' => (string) $retryAfter, 'X-RateLimit-Limit' => (string) $maxPerMinute, 'X-RateLimit-Remaining' => '0']
            );
        }
        RateLimiter::hit($limitKey, 60);
        $remaining = RateLimiter::remaining($limitKey, $maxPerMinute);

        if ($candidate->last_used_at === null || $candidate->last_used_at->lt(now()->subMinute())) {
            $candidate->forceFill(['last_used_at' => now()])->saveQuietly();
        }

        $request->attributes->set('api_key', $candidate);

        /** @var Response $response */
        $response = $next($request);
        $response->headers->set('X-RateLimit-Limit', (string) $maxPerMinute);
        $response->headers->set('X-RateLimit-Remaining', (string) max(0, $remaining));

        return $response;
    }

    private function verifyHmac(Request $request, ApiKey $key): ?Response
    {
        $timestampRaw = trim((string) $request->header('X-Timestamp', ''));
        $signature = trim((string) $request->header('X-Signature', ''));
        if ($timestampRaw === '' || ! ctype_digit($timestampRaw) || $signature === '') {
            return $this->problem($request, 401, 'https://beautyland.ir/probs/hmac-missing', 'HMAC Headers Required', 'هدرهای امضای HMAC (X-Timestamp و X-Signature) الزامی هستند.');
        }

        $skewConfig = config('beautyland.hmac.timestamp_skew_seconds', 300);
        $maxSkew = is_int($skewConfig) || is_numeric($skewConfig) ? (int) $skewConfig : 300;
        $ts = (int) $timestampRaw;
        if (abs((int) now()->timestamp - $ts) > $maxSkew) {
            return $this->problem($request, 401, 'https://beautyland.ir/probs/hmac-expired', 'HMAC Timestamp Expired', 'بازه زمانی درخواست HMAC منقضی شده یا نامعتبر است.');
        }

        $secret = (string) ($key->hmac_secret_encrypted ?? '');
        if ($secret === '') {
            return $this->problem($request, 401, 'https://beautyland.ir/probs/hmac-unconfigured', 'HMAC Misconfigured', 'کلید رمز HMAC برای این سرویس تنظیم نشده است.');
        }

        $method = strtoupper($request->method());
        $body = in_array($method, ['GET', 'HEAD'], true) ? '' : $request->getContent();
        $canonical = $timestampRaw.'.'.$method.'./'.ltrim($request->path(), '/').'.'.$body;
        $expected = hash_hmac('sha256', $canonical, $secret);
        $provided = str_starts_with($signature, 'sha256=') ? substr($signature, 7) : $signature;

        if (! hash_equals($expected, $provided)) {
            return $this->problem($request, 401, 'https://beautyland.ir/probs/hmac-invalid', 'Invalid HMAC Signature', 'امضای دیجیتال HMAC معتبر نیست.');
        }

        return null;
    }

    /**
     * @param array<string, string> $extraHeaders
     */
    private function problem(Request $request, int $status, string $type, string $title, string $detail, array $extraHeaders = []): Response
    {
        $requestId = (string) ($request->attributes->get('request_id') ?? '');

        return response()->json([
            'type' => $type,
            'title' => $title,
            'status' => $status,
            'detail' => $detail,
            'instance' => '/'.ltrim($request->path(), '/'),
            'errors' => [],
            'request_id' => $requestId,
        ], $status, array_merge(['Content-Type' => 'application/problem+json'], $extraHeaders));
    }
}
