<?php

declare(strict_types=1);

namespace App\Services\Sms;

interface SmsProviderInterface
{
    public function send(string $mobile, string $message, ?string $otpCodeForTestTrap = null): bool;
}
