<?php

declare(strict_types=1);

namespace App\Exceptions;

final class ImmutableModelException extends DomainException
{
    public function __construct(string $detail = 'رکوردهای ممیزی و گزارش حسابرسی قابل ویرایش یا حذف نیستند.')
    {
        parent::__construct(
            status: 403,
            errorType: 'https://beautyland.ir/probs/immutable-audit-record',
            title: 'Immutable Audit Record',
            detail: $detail,
        );
    }
}
