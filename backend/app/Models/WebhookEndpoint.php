<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $name
 * @property string $url
 * @property bool $active
 * @property list<string> $events
 * @property string $format
 * @property list<string> $included_sections
 * @property array<string, string>|null $custom_headers
 * @property string|null $secret_token_encrypted
 * @property int $retry_count
 */
final class WebhookEndpoint extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'name',
        'url',
        'active',
        'events',
        'format',
        'included_sections',
        'custom_headers',
        'retry_count',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'secret_token_encrypted',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'active' => 'boolean',
            'events' => 'array',
            'included_sections' => 'array',
            'custom_headers' => 'array',
            'secret_token_encrypted' => 'encrypted',
            'retry_count' => 'integer',
        ];
    }

    /**
     * @return HasMany<WebhookDeliveryLog, $this>
     */
    public function deliveryLogs(): HasMany
    {
        return $this->hasMany(WebhookDeliveryLog::class);
    }
}
