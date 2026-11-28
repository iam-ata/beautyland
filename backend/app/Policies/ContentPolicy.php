<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\User;

final class ContentPolicy
{
    use ChecksStaffPermission;

    public function managePosts(User $user): bool
    {
        return $user->hasPermission('posts.manage');
    }

    public function managePages(User $user): bool
    {
        return $user->hasPermission('pages.manage');
    }

    public function manageCta(User $user): bool
    {
        return $user->hasPermission('cta.manage');
    }

    public function manageMedia(User $user): bool
    {
        return $user->hasPermission('media.manage');
    }

    public function manageCms(User $user): bool
    {
        return $user->hasPermission('cms.manage');
    }

    public function manageSeo(User $user): bool
    {
        return $user->hasPermission('seo.manage');
    }

    public function manageForms(User $user): bool
    {
        return $user->hasPermission('forms.manage');
    }
}
