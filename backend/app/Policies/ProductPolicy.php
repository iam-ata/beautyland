<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Product;
use App\Models\User;

final class ProductPolicy
{
    use ChecksStaffPermission;

    public function viewAny(User $user): bool
    {
        return $user->hasPermission('catalog.read');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('catalog.write');
    }

    public function update(User $user, Product $product): bool
    {
        return $user->hasPermission('catalog.write');
    }

    public function delete(User $user, Product $product): bool
    {
        return $user->hasPermission('catalog.write');
    }

    public function bulk(User $user): bool
    {
        return $user->hasPermission('catalog.bulk');
    }
}
