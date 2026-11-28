<?php

declare(strict_types=1);

namespace App\DTOs;

use Carbon\CarbonInterface;

final readonly class CreateApiKeyData
{
    /**
     * @param  list<string>  $scopes
     * @param  list<string>|null  $allowedIps
     */
    public function __construct(
        public string $name,
        public string $environment,
        public array $scopes,
        public ?array $allowedIps,
        public int $rateLimitPerMinute,
        public bool $requireHmac,
        public ?CarbonInterface $expiresAt,
    ) {
    }
}
