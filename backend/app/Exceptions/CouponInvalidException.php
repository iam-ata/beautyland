<?php

declare(strict_types=1);

namespace App\Exceptions;

final class CouponInvalidException extends DomainException
{
    public function __construct(string $detail = 'کد تخفیف معتبر نیست یا منقضی شده است.')
    {
        parent::__construct(
            status: 422,
            errorType: 'https://beautyland.ir/probs/invalid-coupon',
            title: 'Invalid Coupon',
            detail: $detail,
            errors: [['field' => 'coupon_code', 'code' => 'INVALID_COUPON', 'message' => $detail]],
        );
    }
}
