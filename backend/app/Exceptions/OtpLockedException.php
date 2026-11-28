<?php

declare(strict_types=1);

namespace App\Exceptions;

final class OtpLockedException extends DomainException
{
    public function __construct(int $retryAfterSeconds = 300)
    {
        parent::__construct(
            status: 429,
            errorType: 'https://beautyland.ir/probs/otp-locked',
            title: 'Too Many OTP Attempts',
            detail: 'تعداد تلاش‌های ناموفق بیش از حد مجاز بوده است. لطفاً کمی بعد دوباره تلاش کنید.',
            retryAfterSeconds: $retryAfterSeconds,
        );
    }
}
