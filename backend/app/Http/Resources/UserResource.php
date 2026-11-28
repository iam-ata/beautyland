<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin User
 */
final class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'external_id' => $this->external_id,
            'name' => $this->name,
            'mobile' => $this->mobile,
            'email' => $this->email,
            'username' => $this->username,
            'role' => $this->role->value,
            'status' => $this->status,
            'permissions' => $this->resolvedPermissions(),
            'skin_type' => $this->skin_type,
            'city' => $this->city,
            'address' => $this->address,
            'otp_last_login_at' => $this->otp_last_login_at?->toAtomString(),
        ];
    }
}
