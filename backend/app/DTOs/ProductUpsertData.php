<?php

declare(strict_types=1);

namespace App\DTOs;

use App\Enums\PublishStatus;
use Carbon\CarbonInterface;

final readonly class ProductUpsertData
{
    /**
     * @param  list<string>  $images
     * @param  list<string>  $routineSteps
     * @param  list<string>  $inciTags
     * @param  list<string>  $skinTypes
     * @param  list<string>  $fragranceNotes
     * @param  array<string, mixed>|null  $seoMeta
     * @param  list<array<string, mixed>>  $shades
     * @param  list<array<string, mixed>>  $volumes
     */
    public function __construct(
        public string $slug,
        public string $title,
        public string $titleEn,
        public ?int $brandId,
        public string $brandName,
        public string $brandEn,
        public int $categoryId,
        public string $categorySlug,
        public string $subCategorySlug,
        public bool $inStock,
        public int $stockCount,
        public bool $isFeatured,
        public bool $isFlashDeal,
        public int $discountPercent,
        public int $originalPrice,
        public int $salePrice,
        public ?int $cogs,
        public ?string $expiryLabel,
        public string $thumbnail,
        public array $images,
        public ?string $shortDescription,
        public ?string $descriptionHtml,
        public array $routineSteps,
        public array $inciTags,
        public ?string $inciText,
        public ?float $safetyScore,
        public array $skinTypes,
        public array $fragranceNotes,
        public bool $isVariable,
        public ?array $seoMeta,
        public PublishStatus $publishStatus,
        public ?CarbonInterface $publishAt,
        public ?CarbonInterface $unpublishAt,
        public array $shades,
        public array $volumes,
    ) {
    }
}
