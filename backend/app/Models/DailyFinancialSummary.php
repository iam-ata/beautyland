<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property string $date
 * @property int $active_order_count
 * @property int $cancelled_order_count
 * @property int $gross_merchandise_sales
 * @property int $total_discounts
 * @property int $shipping_collected
 * @property int $vat_collected
 * @property int $total_recognized_sales
 * @property int $settled_sales
 * @property int $total_cogs
 * @property int $total_gateway_fees
 * @property int $manual_income
 * @property int $manual_expenses
 */
final class DailyFinancialSummary extends Model
{
    public $incrementing = false;

    public $timestamps = false;

    protected $primaryKey = 'date';

    protected $keyType = 'string';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'date',
        'active_order_count',
        'cancelled_order_count',
        'gross_merchandise_sales',
        'total_discounts',
        'shipping_collected',
        'vat_collected',
        'total_recognized_sales',
        'settled_sales',
        'total_cogs',
        'total_gateway_fees',
        'manual_income',
        'manual_expenses',
        'updated_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date' => 'string',
            'active_order_count' => 'integer',
            'cancelled_order_count' => 'integer',
            'gross_merchandise_sales' => 'integer',
            'total_discounts' => 'integer',
            'shipping_collected' => 'integer',
            'vat_collected' => 'integer',
            'total_recognized_sales' => 'integer',
            'settled_sales' => 'integer',
            'total_cogs' => 'integer',
            'total_gateway_fees' => 'integer',
            'manual_income' => 'integer',
            'manual_expenses' => 'integer',
            'updated_at' => 'datetime',
        ];
    }
}
