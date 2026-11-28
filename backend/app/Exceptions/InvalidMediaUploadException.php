<?php

declare(strict_types=1);

namespace App\Exceptions;

final class InvalidMediaUploadException extends DomainException
{
    public function __construct(string $detail = 'فایل آپلودشده تصویر معتبر نیست یا مجاز نمی‌باشد.')
    {
        parent::__construct(
            status: 422,
            errorType: 'https://beautyland.ir/probs/invalid-media-upload',
            title: 'Invalid Media Upload',
            detail: $detail,
            errors: [['field' => 'file', 'code' => 'INVALID_MEDIA', 'message' => $detail]],
        );
    }
}
