<?php

declare(strict_types=1);

namespace App\Services\Support;

final readonly class PersianDigitNormalizer
{
    /**
     * @var list<string>
     */
    private const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

    /**
     * @var list<string>
     */
    private const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

    /**
     * @var list<string>
     */
    private const ASCII_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

    public static function normalize(string $value): string
    {
        $converted = str_replace(self::PERSIAN_DIGITS, self::ASCII_DIGITS, $value);

        return str_replace(self::ARABIC_DIGITS, self::ASCII_DIGITS, $converted);
    }

    public static function normalizeMobile(string $mobile): string
    {
        $digits = preg_replace('/[^\d]/', '', self::normalize($mobile)) ?? '';

        if (str_starts_with($digits, '0098') && strlen($digits) >= 14) {
            $digits = '0'.substr($digits, 4);
        } elseif (str_starts_with($digits, '98') && strlen($digits) === 12) {
            $digits = '0'.substr($digits, 2);
        } elseif (str_starts_with($digits, '9') && strlen($digits) === 10) {
            $digits = '0'.$digits;
        }

        return $digits;
    }

    public static function isValidIranMobile(string $mobile): bool
    {
        return preg_match('/^09\d{9}$/', self::normalizeMobile($mobile)) === 1;
    }
}
