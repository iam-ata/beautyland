<?php

declare(strict_types=1);

namespace App\Exceptions;

final class GatewayVerificationException extends DomainException
{
    public function __construct(string $detail = 'تراکنش توسط درگاه پرداخت تایید نشد.')
    {
        parent::__construct(
            status: 422,
            errorType: 'https://beautyland.ir/probs/gateway-verification-failed',
            title: 'Gateway Verification Failed',
            detail: $detail,
        );
    }
}
