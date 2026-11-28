<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\User;

final class CatalogMetaPolicy
{
    use ChecksStaffPermission;

    public function manageCategory(User $user): bool
    {
        return $user->hasPermission('categories.write');
    }

    public function manageBrand(User $user): bool
    {
        return $user->hasPermission('brands.write');
    }

    public function manageCoupon(User $user): bool
    {
        return $user->hasPermission('coupons.manage');
    }

    public function manageQuiz(User $user): bool
    {
        return $user->hasPermission('quiz.write');
    }
}
