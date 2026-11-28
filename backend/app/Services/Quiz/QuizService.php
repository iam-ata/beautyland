<?php

declare(strict_types=1);

namespace App\Services\Quiz;

use App\Models\Product;

final class QuizService
{
    /**
     * @param  list<string>  $concerns
     * @return array{
     *     skin_type: string,
     *     concerns: list<string>,
     *     morning_steps: list<array<string, mixed>>,
     *     evening_steps: list<array<string, mixed>>,
     *     recommended_products: list<array<string, mixed>>
     * }
     */
    public function recommend(string $skinType, array $concerns = [], ?string $budget = null): array
    {
        $maxPrice = match ($budget) {
            'economy' => 850000,
            'balanced' => 2000000,
            default => 50000000,
        };

        $candidates = Product::query()
            ->published()
            ->with(['shades', 'volumes'])
            ->where('in_stock', true)
            ->where('sale_price', '<=', $maxPrice)
            ->get();

        $scored = [];
        foreach ($candidates as $product) {
            $score = 0;
            $skinTypes = is_array($product->skin_types) ? $product->skin_types : [];
            if ($skinType !== '' && in_array($skinType, $skinTypes, true)) {
                $score += 5;
            }
            if (in_array('همه انواع پوست', $skinTypes, true)) {
                $score += 2;
            }

            $haystack = mb_strtolower($product->title.' '.($product->short_description ?? '').' '.($product->inci_text ?? ''));
            foreach ($concerns as $concern) {
                $needle = mb_strtolower(trim($concern));
                if ($needle !== '' && str_contains($haystack, $needle)) {
                    $score += 3;
                }
            }

            if ($product->is_featured) {
                $score += 1;
            }

            if ($score > 0 || $candidates->count() <= 8) {
                $scored[] = ['score' => $score, 'product' => $product];
            }
        }

        usort($scored, static fn (array $a, array $b): int => $b['score'] <=> $a['score']);
        $topProducts = array_slice(array_map(static fn (array $row): Product => $row['product'], $scored), 0, 6);

        $serialized = array_map(static fn (Product $p): array => [
            'id' => $p->id,
            'slug' => $p->slug,
            'title' => $p->title,
            'brand_name' => $p->brand_name,
            'sale_price' => $p->sale_price,
            'thumbnail' => $p->thumbnail,
            'skin_types' => $p->skin_types,
            'routine_steps' => $p->routine_steps,
        ], $topProducts);

        return [
            'skin_type' => $skinType,
            'concerns' => $concerns,
            'morning_steps' => [
                ['step' => 1, 'title' => 'پاک‌کننده ملایم', 'product' => $serialized[0] ?? null],
                ['step' => 2, 'title' => 'سرم درمانی / آبرسان', 'product' => $serialized[1] ?? ($serialized[0] ?? null)],
                ['step' => 3, 'title' => 'ضد آفتاب روزانه', 'product' => $serialized[2] ?? ($serialized[0] ?? null)],
            ],
            'evening_steps' => [
                ['step' => 1, 'title' => 'شستشوی شبانه', 'product' => $serialized[0] ?? null],
                ['step' => 2, 'title' => 'ترمیم‌کننده و تغذیه پوست', 'product' => $serialized[3] ?? ($serialized[1] ?? null)],
            ],
            'recommended_products' => $serialized,
        ];
    }
}
