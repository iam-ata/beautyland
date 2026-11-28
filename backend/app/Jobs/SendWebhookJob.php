<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Services\Webhook\WebhookDispatcher;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

final class SendWebhookJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /**
     * @param  array<string, mixed>  $payload
     */
    public function __construct(
        public readonly string $event,
        public readonly array $payload,
    ) {
        $this->onQueue('default');
    }

    public function handle(WebhookDispatcher $dispatcher): void
    {
        $dispatcher->dispatchEvent($this->event, $this->payload);
    }
}
