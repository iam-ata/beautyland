<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Enums\SmsEvent;
use App\Services\Sms\SmsDriverManager;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

final class SendSmsJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /**
     * @param  array<string, string>  $variables
     */
    public function __construct(
        public readonly SmsEvent $event,
        public readonly string $mobile,
        public readonly array $variables = [],
        public readonly string $fallbackTemplate = '',
    ) {
        $this->onQueue('high');
    }

    public function handle(SmsDriverManager $smsManager): void
    {
        $smsManager->sendEvent($this->event, $this->mobile, $this->variables, $this->fallbackTemplate);
    }
}
