<?php

declare(strict_types=1);

namespace App\Services\Sms;

use App\Enums\SmsEvent;
use App\Models\SmsTemplate;
use Illuminate\Support\Facades\Schema;

final class SmsDriverManager
{
    public function driver(): SmsProviderInterface
    {
        $driverName = config('beautyland.sms.driver', 'log');
        $name = is_string($driverName) ? strtolower($driverName) : 'log';

        return match ($name) {
            'kavenegar' => new KavenegarDriver(
                apiKey: $this->cfgString('beautyland.sms.kavenegar_api_key'),
                sender: $this->cfgString('beautyland.sms.kavenegar_sender', '10008663'),
            ),
            'melipayamak' => new MelipayamakDriver(
                username: $this->cfgString('beautyland.sms.melipayamak_username'),
                password: $this->cfgString('beautyland.sms.melipayamak_password'),
                from: $this->cfgString('beautyland.sms.melipayamak_from'),
            ),
            default => new LogSmsDriver(),
        };
    }

    /**
     * @param  array<string, string>  $variables
     */
    public function sendEvent(
        SmsEvent $event,
        string $mobile,
        array $variables = [],
        string $fallbackTemplate = '',
        ?string $otpCodeForTestTrap = null,
    ): bool {
        $templateBody = $fallbackTemplate;

        if (Schema::hasTable('sms_templates')) {
            $tpl = SmsTemplate::query()->where('event', $event->value)->first();
            if ($tpl !== null) {
                if (! $tpl->enabled) {
                    return false;
                }
                $templateBody = $tpl->template;
            }
        }

        if ($templateBody === '') {
            $templateBody = 'Beauty Land notification';
        }

        foreach ($variables as $key => $val) {
            $templateBody = str_replace('{'.$key.'}', $val, $templateBody);
        }

        return $this->driver()->send($mobile, $templateBody, $otpCodeForTestTrap);
    }

    private function cfgString(string $key, string $default = ''): string
    {
        $val = config($key, $default);

        return is_string($val) ? $val : $default;
    }
}
