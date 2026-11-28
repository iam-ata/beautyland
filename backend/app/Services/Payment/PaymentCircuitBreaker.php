<?php

declare(strict_types=1);

namespace App\Services\Payment;

use App\Exceptions\CircuitOpenException;
use Illuminate\Support\Facades\Cache;

final class PaymentCircuitBreaker
{
    public function guardOpen(string $serviceKey): void
    {
        $openUntil = Cache::get($this->openKey($serviceKey));
        if (is_int($openUntil) && $openUntil > time()) {
            throw new CircuitOpenException($serviceKey, max(1, $openUntil - time()));
        }
    }

    public function recordSuccess(string $serviceKey): void
    {
        Cache::forget($this->failureKey($serviceKey));
        Cache::forget($this->openKey($serviceKey));
    }

    public function recordFailure(string $serviceKey): void
    {
        $rawThreshold = config('beautyland.circuit_breaker.failure_threshold', 5);
        $rawCooldown = config('beautyland.circuit_breaker.cooldown_seconds', 60);
        $threshold = is_numeric($rawThreshold) ? max(1, (int) $rawThreshold) : 5;
        $cooldown = is_numeric($rawCooldown) ? max(5, (int) $rawCooldown) : 60;

        $fKey = $this->failureKey($serviceKey);
        $count = Cache::get($fKey);
        $next = (is_int($count) ? $count : 0) + 1;
        Cache::put($fKey, $next, $cooldown);

        if ($next >= $threshold) {
            Cache::put($this->openKey($serviceKey), time() + $cooldown, $cooldown);
        }
    }

    private function failureKey(string $serviceKey): string
    {
        return 'cb:fail:'.$serviceKey;
    }

    private function openKey(string $serviceKey): string
    {
        return 'cb:open:'.$serviceKey;
    }
}
