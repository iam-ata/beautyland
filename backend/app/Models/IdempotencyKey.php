<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $actor_key
 * @property string $endpoint
 * @property string $idempotency_key
 * @property string $request_hash
 * @property int|null $response_status
 * @property string|null $response_body
 * @property \Carbon\CarbonInterface $expires_at
 */
final class IdempotencyKey extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'actor_key',
        'endpoint',
        'idempotency_key',
        'request_hash',
        'response_status',
        'response_body',
        'expires_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'response_status' => 'integer',
            'expires_at' => 'datetime',
        ];
    }
}
