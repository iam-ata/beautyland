<?php

declare(strict_types=1);

namespace App\Services\Checkout;

use App\Exceptions\IdempotencyConflictException;
use App\Models\IdempotencyKey;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;

final class IdempotencyService
{
    /**
     * @param  array<string, mixed>  $payload
     * @param  callable(): array{status: int, body: array<string, mixed>}  $operation
     */
    public function execute(
        string $actorKey,
        string $endpoint,
        ?string $idempotencyKey,
        array $payload,
        callable $operation,
    ): JsonResponse {
        $key = $idempotencyKey !== null ? trim($idempotencyKey) : '';
        if ($key === '') {
            $result = $operation();

            return response()->json($result['body'], $result['status']);
        }

        $encodedPayload = json_encode($payload, JSON_THROW_ON_ERROR);
        $requestHash = hash('sha256', $encodedPayload);

        $existing = IdempotencyKey::query()
            ->where('actor_key', $actorKey)
            ->where('endpoint', $endpoint)
            ->where('idempotency_key', $key)
            ->first();

        if ($existing !== null) {
            return $this->resolveExisting($existing, $requestHash);
        }

        $ttlRaw = config('beautyland.checkout.idempotency_ttl_hours', 24);
        $ttlHours = is_numeric($ttlRaw) ? max(1, (int) $ttlRaw) : 24;

        $record = null;
        for ($attempt = 1; $attempt <= 15; $attempt++) {
            try {
                $record = IdempotencyKey::query()->create([
                    'actor_key' => $actorKey,
                    'endpoint' => $endpoint,
                    'idempotency_key' => $key,
                    'request_hash' => $requestHash,
                    'response_status' => null,
                    'response_body' => null,
                    'expires_at' => now()->addHours($ttlHours),
                ]);
                break;
            } catch (QueryException $qe) {
                if ($this->isUniqueConstraintViolation($qe)) {
                    return $this->awaitOrReplay($actorKey, $endpoint, $key, $requestHash);
                }
                if (! str_contains(strtolower($qe->getMessage()), 'database is locked') || $attempt === 15) {
                    throw $qe;
                }
                usleep(random_int(15000, 60000));
            }
        }

        if ($record === null) {
            return $this->awaitOrReplay($actorKey, $endpoint, $key, $requestHash);
        }

        try {
            $result = $operation();
            $encoded = json_encode($result['body'], JSON_THROW_ON_ERROR);
            for ($attempt = 1; $attempt <= 15; $attempt++) {
                try {
                    $record->forceFill([
                        'response_status' => $result['status'],
                        'response_body' => $encoded,
                    ])->save();
                    break;
                } catch (QueryException $qe) {
                    if (! str_contains(strtolower($qe->getMessage()), 'database is locked') || $attempt === 15) {
                        throw $qe;
                    }
                    usleep(random_int(15000, 50000));
                }
            }

            return response()->json($result['body'], $result['status']);
        } catch (\Throwable $e) {
            for ($attempt = 1; $attempt <= 15; $attempt++) {
                try {
                    IdempotencyKey::query()
                        ->where('id', $record->id)
                        ->whereNull('response_status')
                        ->delete();
                    break;
                } catch (QueryException $qe) {
                    if (! str_contains(strtolower($qe->getMessage()), 'database is locked') || $attempt === 15) {
                        break;
                    }
                    usleep(random_int(15000, 50000));
                }
            }

            throw $e;
        }
    }

    private function resolveExisting(IdempotencyKey $record, string $requestHash): JsonResponse
    {
        if ($record->expires_at->isPast()) {
            $record->delete();
            throw new IdempotencyConflictException('کلید تکرارپذیری منقضی شده است؛ لطفاً با شناسه جدید تلاش کنید.');
        }

        if (! hash_equals($record->request_hash, $requestHash)) {
            throw new IdempotencyConflictException();
        }

        if ($record->response_status !== null && $record->response_body !== null) {
            /** @var array<string, mixed> $decoded */
            $decoded = json_decode($record->response_body, true, 512, JSON_THROW_ON_ERROR);

            return response()->json($decoded, $record->response_status, [
                'X-Idempotent-Replayed' => 'true',
            ]);
        }

        return $this->awaitOrReplay(
            $record->actor_key,
            $record->endpoint,
            $record->idempotency_key,
            $requestHash
        );
    }

    private function awaitOrReplay(
        string $actorKey,
        string $endpoint,
        string $key,
        string $requestHash
    ): JsonResponse {
        for ($i = 0; $i < 80; $i++) {
            $row = IdempotencyKey::query()
                ->where('actor_key', $actorKey)
                ->where('endpoint', $endpoint)
                ->where('idempotency_key', $key)
                ->first();

            if ($row === null) {
                throw new IdempotencyConflictException('درخواست قبلی در حال بررسی با خطا متوقف شد؛ دوباره تلاش کنید.');
            }

            if (! hash_equals($row->request_hash, $requestHash)) {
                throw new IdempotencyConflictException();
            }

            if ($row->response_status !== null && $row->response_body !== null) {
                /** @var array<string, mixed> $decoded */
                $decoded = json_decode($row->response_body, true, 512, JSON_THROW_ON_ERROR);

                return response()->json($decoded, $row->response_status, [
                    'X-Idempotent-Replayed' => 'true',
                ]);
            }

            usleep(25000);
        }

        throw new IdempotencyConflictException('درخواست تکراری هنوز در حال پردازش است؛ لطفاً چند لحظه بعد تلاش کنید.');
    }

    private function isUniqueConstraintViolation(QueryException $qe): bool
    {
        $sqlState = (string) ($qe->errorInfo[0] ?? $qe->getCode());
        $driverCode = (int) ($qe->errorInfo[1] ?? 0);

        return $sqlState === '23000' || $sqlState === '23505' || $driverCode === 1062 || $driverCode === 19;
    }
}
