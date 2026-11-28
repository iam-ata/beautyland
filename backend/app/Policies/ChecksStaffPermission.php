<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;

trait ChecksStaffPermission
{
    public function before(User $user, string $ability): ?bool
    {
        if ($user->status === 'active' && $user->role === UserRole::SuperAdmin) {
            return true;
        }

        return null;
    }
}
