<?php

declare(strict_types=1);

namespace App\Services\Support;

use App\Enums\PublishStatus;
use App\Models\Coupon;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

final readonly class JalaliDateConverter
{
    /**
     * @var list<int>
     */
    private const JALALI_MONTH_DAYS = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 29];

    /**
     * @var list<int>
     */
    private const GREGORIAN_MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

    /**
     * Ported 1:1 from src/services/scheduler.ts (K. Roozbeh algorithm).
     *
     * @return array{year: int, month: int, day: int}
     */
    public static function jalaliToGregorian(int $jy, int $jm, int $jd): array
    {
        $jyAdj = $jy - 979;
        $jmAdj = $jm - 1;
        $jdAdj = $jd - 1;

        $jDayNo = 365 * $jyAdj + intdiv($jyAdj, 33) * 8 + intdiv(($jyAdj % 33) + 3, 4);
        for ($i = 0; $i < $jmAdj; $i++) {
            $jDayNo += self::JALALI_MONTH_DAYS[$i] ?? 30;
        }
        $jDayNo += $jdAdj;

        $gDayNo = $jDayNo + 79;
        $gy = 1600 + 400 * intdiv($gDayNo, 146097);
        $gDayNo %= 146097;

        $leap = true;
        if ($gDayNo >= 36525) {
            $gDayNo--;
            $gy += 100 * intdiv($gDayNo, 36524);
            $gDayNo %= 36524;
            if ($gDayNo >= 365) {
                $gDayNo++;
            } else {
                $leap = false;
            }
        }

        $gy += 4 * intdiv($gDayNo, 1461);
        $gDayNo %= 1461;

        if ($gDayNo >= 366) {
            $leap = false;
            $gDayNo--;
            $gy += intdiv($gDayNo, 365);
            $gDayNo %= 365;
        }

        $monthIndex = 0;
        for ($i = 0; $i < 11; $i++) {
            $daysInMonth = self::GREGORIAN_MONTH_DAYS[$i] + ($i === 1 && $leap ? 1 : 0);
            if ($gDayNo < $daysInMonth) {
                break;
            }
            $gDayNo -= $daysInMonth;
            $monthIndex = $i + 1;
        }

        return [
            'year' => $gy,
            'month' => $monthIndex + 1,
            'day' => $gDayNo + 1,
        ];
    }

    public static function parseExpiryOrIso(?string $value): ?CarbonImmutable
    {
        if ($value === null) {
            return null;
        }

        $trimmed = PersianDigitNormalizer::normalize(trim($value));
        if ($trimmed === '') {
            return null;
        }

        if (preg_match('/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/', $trimmed, $matches) === 1) {
            $year = (int) $matches[1];
            $month = (int) $matches[2];
            $day = (int) $matches[3];

            if ($month < 1 || $month > 12 || $day < 1 || $day > 31) {
                return null;
            }

            if ($year >= 1300 && $year <= 1599) {
                $g = self::jalaliToGregorian($year, $month, $day);

                return CarbonImmutable::create($g['year'], $g['month'], $g['day'], 23, 59, 59, 'Asia/Tehran');
            }

            return CarbonImmutable::create($year, $month, $day, 23, 59, 59, 'Asia/Tehran');
        }

        try {
            return CarbonImmutable::parse($trimmed);
        } catch (\Throwable) {
            return null;
        }
    }

    public static function isCouponActiveAt(Coupon $coupon, ?CarbonImmutable $now = null): bool
    {
        if (! $coupon->active) {
            return false;
        }

        $at = $now ?? CarbonImmutable::now('Asia/Tehran');

        if ($coupon->expires_at_utc !== null && $at->gt($coupon->expires_at_utc)) {
            return false;
        }

        $expires = self::parseExpiryOrIso($coupon->expires_at);
        if ($expires !== null && $at->gt($expires)) {
            return false;
        }

        if ($coupon->max_uses > 0 && $coupon->used_count >= $coupon->max_uses) {
            return false;
        }

        return true;
    }

    public static function isEntityPublishedAt(
        PublishStatus $status,
        ?CarbonInterface $publishAt,
        ?CarbonInterface $unpublishAt,
        ?CarbonImmutable $now = null
    ): bool {
        if ($status === PublishStatus::Draft) {
            return false;
        }

        $at = $now ?? CarbonImmutable::now();

        if ($status === PublishStatus::Scheduled && $publishAt !== null && $at->lt($publishAt)) {
            return false;
        }

        if ($unpublishAt !== null && $at->gte($unpublishAt)) {
            return false;
        }

        return true;
    }
}
