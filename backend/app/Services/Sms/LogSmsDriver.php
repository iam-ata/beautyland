<?php

declare(strict_types=1);

namespace App\Services\Sms;

use Illuminate\Support\Facades\Log;

final class LogSmsDriver implements SmsProviderInterface
{
    /**
     * In-memory OTP test trap strictly populated only when running unit/feature tests.
     *
     * @var array<string, string>
     */
    private static array $testingLastOtpByMobile = [];

    public function send(string $mobile, string $message, ?string $otpCodeForTestTrap = null): bool
    {
        if (app()->runningUnitTests() && $otpCodeForTestTrap !== null) {
            self::$testingLastOtpByMobile[$mobile] = $otpCodeForTestTrap;
        }

        $masked = strlen($mobile) >= 7
            ? substr($mobile, 0, 4).'***'.substr($mobile, -3)
            : '***';

        Log::info('SMS queued (log driver)', [
            'mobile_masked' => $masked,
            'length' => strlen($message),
        ]);

        return true;
    }

    public static function testingLastOtp(string $mobile): ?string
    {
        if (! app()->runningUnitTests()) {
            return null;
        }

        return self::$testingLastOtpByMobile[$mobile] ?? null;
    }

    public static function resetTestingTrap(): void
    {
        self::$testingLastOtpByMobile = [];
    }
}
