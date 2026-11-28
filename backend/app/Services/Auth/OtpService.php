<?php

declare(strict_types=1);

namespace App\Services\Auth;

use App\Enums\SmsEvent;
use App\Enums\UserRole;
use App\Exceptions\DomainException;
use App\Exceptions\OtpInvalidException;
use App\Exceptions\OtpLockedException;
use App\Models\OtpCode;
use App\Models\User;
use App\Services\Security\AuditLogger;
use App\Services\Sms\SmsDriverManager;
use App\Services\Support\PersianDigitNormalizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class OtpService
{
    public function __construct(
        private readonly SmsDriverManager $smsManager,
        private readonly AuditLogger $auditLogger,
    ) {
    }

    /**
     * @return array{expires_in: int, masked_mobile: string}
     */
    public function requestOtp(string $rawMobile, ?Request $request = null): array
    {
        $mobile = PersianDigitNormalizer::normalizeMobile($rawMobile);
        if (! PersianDigitNormalizer::isValidIranMobile($mobile)) {
            throw new DomainException(
                status: 422,
                errorType: 'https://beautyland.ir/probs/invalid-mobile',
                title: 'Invalid Mobile Number',
                detail: 'شماره موبایل باید با 09 شروع شده و ۱۱ رقم باشد.',
                errors: [['field' => 'mobile', 'code' => 'INVALID_MOBILE', 'message' => 'فرمت شماره موبایل صحیح نیست.']],
            );
        }

        $ttlSeconds = $this->cfgInt('beautyland.otp.ttl_seconds', 120);
        $maxAttempts = $this->cfgInt('beautyland.otp.max_attempts', 5);
        $code = (string) random_int(100000, 999999);

        DB::transaction(function () use ($mobile, $code, $ttlSeconds, $maxAttempts, $request): void {
            $activeLock = OtpCode::query()
                ->where('mobile', $mobile)
                ->whereNotNull('locked_until')
                ->where('locked_until', '>', now())
                ->lockForUpdate()
                ->orderByDesc('id')
                ->first();

            if ($activeLock !== null && $activeLock->locked_until !== null) {
                $retryAfter = max(1, (int) now()->diffInSeconds($activeLock->locked_until, false));
                throw new OtpLockedException($retryAfter);
            }

            OtpCode::query()
                ->where('mobile', $mobile)
                ->whereNull('consumed_at')
                ->update(['consumed_at' => now()]);

            OtpCode::query()->create([
                'mobile' => $mobile,
                'code_hash' => $this->hashCode($mobile, $code),
                'attempts' => 0,
                'max_attempts' => $maxAttempts,
                'expires_at' => now()->addSeconds($ttlSeconds),
                'ip_address' => ($request ?? request())->ip(),
            ]);
        });

        $this->smsManager->sendEvent(
            event: SmsEvent::OtpVerification,
            mobile: $mobile,
            variables: ['code' => $code],
            fallbackTemplate: 'کد تایید بیوتی لند: {code}',
            otpCodeForTestTrap: $code,
        );

        return [
            'expires_in' => $ttlSeconds,
            'masked_mobile' => substr($mobile, 0, 4).'***'.substr($mobile, -3),
        ];
    }

    public function verifyOtp(string $rawMobile, string $rawCode, ?Request $request = null): User
    {
        $mobile = PersianDigitNormalizer::normalizeMobile($rawMobile);
        $code = preg_replace('/[^\d]/', '', PersianDigitNormalizer::normalize($rawCode)) ?? '';

        if (! PersianDigitNormalizer::isValidIranMobile($mobile) || strlen($code) !== 6) {
            throw new OtpInvalidException();
        }

        $lockoutSeconds = $this->cfgInt('beautyland.otp.lockout_seconds', 300);

        /** @var array{status: string, user?: User, retry_after?: int} $outcome */
        $outcome = DB::transaction(function () use ($mobile, $code, $lockoutSeconds, $request): array {
            $latest = OtpCode::query()
                ->where('mobile', $mobile)
                ->lockForUpdate()
                ->orderByDesc('id')
                ->first();

            if ($latest === null) {
                return ['status' => 'invalid'];
            }

            if ($latest->locked_until !== null && $latest->locked_until->isFuture()) {
                return [
                    'status' => 'locked',
                    'retry_after' => max(1, (int) now()->diffInSeconds($latest->locked_until, false)),
                ];
            }

            if ($latest->consumed_at !== null || $latest->expires_at->isPast()) {
                return ['status' => 'invalid'];
            }

            $expected = $this->hashCode($mobile, $code);
            if (! hash_equals($latest->code_hash, $expected)) {
                $nextAttempts = $latest->attempts + 1;
                $updates = ['attempts' => $nextAttempts];
                $shouldLock = $nextAttempts >= $latest->max_attempts;
                if ($shouldLock) {
                    $updates['locked_until'] = now()->addSeconds($lockoutSeconds);
                }

                $latest->forceFill($updates)->save();

                return $shouldLock
                    ? ['status' => 'locked', 'retry_after' => $lockoutSeconds]
                    : ['status' => 'invalid'];
            }

            $latest->forceFill(['consumed_at' => now()])->save();

            $existing = User::query()->where('mobile', $mobile)->first();
            if ($existing !== null) {
                if ($existing->status !== 'active') {
                    return ['status' => 'suspended'];
                }

                $existing->forceFill(['otp_last_login_at' => now()])->save();
                $account = $existing;
            } else {
                $created = new User([
                    'name' => 'کاربر بیوتی لند',
                ]);
                $created->mobile = $mobile;
                $created->role = UserRole::Customer;
                $created->status = 'active';
                $created->otp_last_login_at = now();
                $created->save();
                $account = $created;
            }

            $this->auditLogger->record(
                actor: $account,
                action: 'auth.otp_verified',
                targetType: 'user',
                targetId: (string) $account->id,
                summary: 'ورود مشتری با کد یکبارمصرف',
                metadata: ['mobile_tail' => substr($mobile, -4)],
                request: $request,
            );

            return ['status' => 'ok', 'user' => $account];
        });

        if ($outcome['status'] === 'locked') {
            throw new OtpLockedException($outcome['retry_after'] ?? $lockoutSeconds);
        }
        if ($outcome['status'] === 'suspended') {
            throw new DomainException(
                status: 403,
                errorType: 'https://beautyland.ir/probs/account-suspended',
                title: 'Account Inactive',
                detail: 'حساب کاربری شما غیرفعال شده است.',
            );
        }
        if ($outcome['status'] !== 'ok' || ! isset($outcome['user'])) {
            throw new OtpInvalidException();
        }

        return $outcome['user'];
    }

    private function hashCode(string $mobile, string $code): string
    {
        $appKeyRaw = config('app.key', 'beautyland-fallback-key');
        $appKey = is_string($appKeyRaw) ? $appKeyRaw : 'beautyland-fallback-key';

        return hash_hmac('sha256', $mobile.'|'.$code, $appKey);
    }

    private function cfgInt(string $key, int $default): int
    {
        $val = config($key, $default);

        return is_numeric($val) ? (int) $val : $default;
    }
}
