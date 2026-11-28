<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $webhook_endpoint_id
 * @property string $event
 * @property string $target_url
 * @property string $status
 * @property int|null $http_status
 * @property int $duration_ms
 * @property string $request_payload_json
 * @property string|null $response_snippet
 * @property int $attempt_count
 */
final class WebhookDeliveryLog extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'webhook_endpoint_id',
        'event',
        'target_url',
        'status',
        'http_status',
        'duration_ms',
        'request_payload_json',
        'response_snippet',
        'attempt_count',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'http_status' => 'integer',
            'duration_ms' => 'integer',
            'attempt_count' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<WebhookEndpoint, $this>
     */
    public function endpoint(): BelongsTo
    {
        return $this->belongsTo(WebhookEndpoint::class, 'webhook_endpoint_id');
    }
}
