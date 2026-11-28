<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\OrderStatus;
use App\Enums\PaymentGatewayCode;
use App\Enums\SettlementStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $order_number
 * @property int|null $user_id
 * @property string $customer_name
 * @property string $mobile
 * @property string|null $email
 * @property string $province
 * @property string $city
 * @property string $address
 * @property string $postal_code
 * @property int $subtotal
 * @property int $discount
 * @property string|null $coupon_code
 * @property int $shipping_cost
 * @property int $vat_amount
 * @property int $gateway_fee
 * @property int $total
 * @property string $payment_method
 * @property PaymentGatewayCode $gateway_code
 * @property string|null $gateway_title
 * @property string $shipping_method
 * @property string|null $shipping_title
 * @property OrderStatus $status
 * @property string $tracking_code
 * @property string|null $notes
 * @property SettlementStatus $settlement_status
 * @property array<string, mixed>|null $cancel_return_request
 * @property bool $stock_restored
 * @property \Carbon\CarbonInterface|null $reservation_expires_at
 * @property string $source
 * @property string|null $receipt_media_url
 * @property string $shamsi_created_at
 * @property \Carbon\CarbonInterface $iso_date
 */
final class Order extends Model
{
    use SoftDeletes;

    /**
     * Intentionally omits computed money, status, settlement_status, stock_restored from mass-assignment.
     *
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'customer_name',
        'mobile',
        'email',
        'province',
        'city',
        'address',
        'postal_code',
        'notes',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'subtotal' => 'integer',
            'discount' => 'integer',
            'shipping_cost' => 'integer',
            'vat_amount' => 'integer',
            'gateway_fee' => 'integer',
            'total' => 'integer',
            'gateway_code' => PaymentGatewayCode::class,
            'status' => OrderStatus::class,
            'settlement_status' => SettlementStatus::class,
            'cancel_return_request' => 'array',
            'stock_restored' => 'boolean',
            'reservation_expires_at' => 'datetime',
            'iso_date' => 'date',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<OrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * @return HasMany<PaymentTransaction, $this>
     */
    public function transactions(): HasMany
    {
        return $this->hasMany(PaymentTransaction::class);
    }

    /**
     * @return HasMany<StockReservation, $this>
     */
    public function reservations(): HasMany
    {
        return $this->hasMany(StockReservation::class);
    }
}
