<?php

declare(strict_types=1);

namespace App\Services\Settings;

use App\Models\CmsSetting;
use App\Observers\BootstrapCacheObserver;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;

final class StorefrontRulesProvider
{
    /**
     * @return array{
     *     vatPct: float,
     *     freeShippingThreshold: int,
     *     minOrderAmount: int,
     *     maxOrderQtyPerItem: int,
     *     codMaxAmount: int,
     *     returnWindowDays: int,
     *     taxInvoicePrefix: string,
     *     maintenanceMode: bool
     * }
     */
    public function rules(): array
    {
        $defaults = [
            'vatPct' => 10.0,
            'freeShippingThreshold' => 2500000,
            'minOrderAmount' => 150000,
            'maxOrderQtyPerItem' => 10,
            'codMaxAmount' => 5000000,
            'returnWindowDays' => 7,
            'taxInvoicePrefix' => 'BL-INV-',
            'maintenanceMode' => false,
        ];

        if (! Schema::hasTable('cms_settings')) {
            return $defaults;
        }

        /** @var array{vatPct: float, freeShippingThreshold: int, minOrderAmount: int, maxOrderQtyPerItem: int, codMaxAmount: int, returnWindowDays: int, taxInvoicePrefix: string, maintenanceMode: bool} $resolved */
        $resolved = Cache::remember(BootstrapCacheObserver::KEY_RULES_PAYLOAD, 300, static function () use ($defaults): array {
            $rulesRow = CmsSetting::query()->find('rules');
            $maintRow = CmsSetting::query()->find('maintenanceMode');

            $raw = is_array($rulesRow?->payload) ? $rulesRow->payload : [];
            $maintPayload = $maintRow?->payload;
            $maintEnabled = is_array($maintPayload) && array_key_exists('value', $maintPayload)
                ? (bool) $maintPayload['value']
                : $defaults['maintenanceMode'];

            return [
                'vatPct' => isset($raw['vatPct']) && is_numeric($raw['vatPct']) ? (float) $raw['vatPct'] : $defaults['vatPct'],
                'freeShippingThreshold' => isset($raw['freeShippingThreshold']) && is_numeric($raw['freeShippingThreshold']) ? (int) $raw['freeShippingThreshold'] : $defaults['freeShippingThreshold'],
                'minOrderAmount' => isset($raw['minOrderAmount']) && is_numeric($raw['minOrderAmount']) ? (int) $raw['minOrderAmount'] : $defaults['minOrderAmount'],
                'maxOrderQtyPerItem' => isset($raw['maxOrderQtyPerItem']) && is_numeric($raw['maxOrderQtyPerItem']) ? (int) $raw['maxOrderQtyPerItem'] : $defaults['maxOrderQtyPerItem'],
                'codMaxAmount' => isset($raw['codMaxAmount']) && is_numeric($raw['codMaxAmount']) ? (int) $raw['codMaxAmount'] : $defaults['codMaxAmount'],
                'returnWindowDays' => isset($raw['returnWindowDays']) && is_numeric($raw['returnWindowDays']) ? (int) $raw['returnWindowDays'] : $defaults['returnWindowDays'],
                'taxInvoicePrefix' => isset($raw['taxInvoicePrefix']) && is_string($raw['taxInvoicePrefix']) ? $raw['taxInvoicePrefix'] : $defaults['taxInvoicePrefix'],
                'maintenanceMode' => $maintEnabled,
            ];
        });

        return $resolved;
    }

    public function getSlice(string $key, mixed $default = null): mixed
    {
        if (! Schema::hasTable('cms_settings')) {
            return $default;
        }

        $row = CmsSetting::query()->find($key);
        if ($row === null) {
            return $default;
        }

        $payload = $row->payload;
        if (is_array($payload) && array_key_exists('__scalar', $payload)) {
            return $payload['__scalar'];
        }

        if (is_array($payload) && count($payload) === 1 && array_key_exists('value', $payload) && in_array($key, ['maintenanceMode', 'siteNotice', 'whatsappNumber'], true)) {
            return $payload['value'];
        }

        return $payload;
    }

    public function putSlice(string $key, mixed $value): void
    {
        $stored = is_array($value) ? $value : ($key === 'maintenanceMode' ? ['value' => (bool) $value] : ['__scalar' => $value]);

        CmsSetting::query()->updateOrCreate(
            ['key' => $key],
            ['payload' => $stored],
        );

        BootstrapCacheObserver::invalidate();
    }
}
