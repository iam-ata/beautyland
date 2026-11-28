<?php

declare(strict_types=1);

namespace App\Exceptions;

final class OtpInvalidException extends DomainException
{
    public function __construct(string $detail = 'کد یکبارمصرف نامعتبر یا منقضی شده است.')
    {
        parent::__construct(
            status: 422,
            errorType: 'https://beautyland.ir/probs/invalid-otp',
            title: 'Invalid OTP Code',
            detail: $detail,
            errors: [['field' => 'code', 'code' => 'INVALID_OTP', 'message' => $detail]],
        );
    }
}
