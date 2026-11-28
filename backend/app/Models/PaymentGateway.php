<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $code
 * @property string $title
 * @property string $description
 * @property bool $enabled
 * @property bool $is_default
 * @property string $mode
 * @property string $merchant_id
 * @property string|null $terminal_id
 * @property string|null $secret_key_encrypted
 * @property string|null $card_number
 * @property string|null $iban
 * @property string|null $account_holder
 * @property float $fee_pct
 * @property int $min_order_amount
 * @property int $max_order_amount
 * @property string|null $badge_text
 * @property string|null $last_tested_at
 * @property string|null $last_test_status
 */
final class PaymentGateway extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'external_id',
        'code',
        'title',
        'description',
        'enabled',
        'is_default',
        'mode',
        'merchant_id',
        'terminal_id',
        'secret_key_encrypted',
        'card_number',
        'iban',
        'account_holder',
        'fee_pct',
        'min_order_amount',
        'max_order_amount',
        'badge_text',
        'last_tested_at',
        'last_test_status',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'secret_key_encrypted',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'is_default' => 'boolean',
            'secret_key_encrypted' => 'encrypted',
            'fee_pct' => 'float',
            'min_order_amount' => 'integer',
            'max_order_amount' => 'integer',
        ];
    }
}
