<?php

declare(strict_types=1);

namespace App\Services\Security;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;

final class AuditLogger
{
    /**
     * @param  array<string, mixed>  $metadata
     */
    public function record(
        ?User $actor,
        string $action,
        string $targetType,
        string $targetId,
        string $summary,
        array $metadata = [],
        ?Request $request = null,
    ): AuditLog {
        $req = $request ?? request();

        return AuditLog::query()->create([
            'actor_id' => $actor?->id,
            'actor_name' => $actor !== null ? $actor->name : 'system',
            'actor_role' => $actor !== null ? $actor->role->value : 'system',
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'summary' => $summary,
            'ip_address' => $req->ip(),
            'request_id' => (string) ($req->attributes->get('request_id') ?? ''),
            'metadata' => $metadata,
        ]);
    }
}
