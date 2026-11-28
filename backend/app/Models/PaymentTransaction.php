<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $order_id
 * @property string $gateway_code
 * @property string|null $authority_or_ref
 * @property string|null $reference_id
 * @property int $amount
 * @property string $status
 * @property \Carbon\CarbonInterface|null $verified_at
 * @property array<string, mixed>|null $raw_payload
 */
final class PaymentTransaction extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'order_id',
        'gateway_code',
        'authority_or_ref',
        'reference_id',
        'amount',
        'status',
        'verified_at',
        'raw_payload',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'verified_at' => 'datetime',
            'raw_payload' => 'array',
        ];
    }

    /**
     * @return BelongsTo<Order, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
