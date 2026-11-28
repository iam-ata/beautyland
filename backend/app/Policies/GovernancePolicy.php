<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\User;

final class GovernancePolicy
{
    use ChecksStaffPermission;

    public function readAccounting(User $user): bool
    {
        return $user->hasPermission('accounting.read');
    }

    public function manageLedger(User $user): bool
    {
        return $user->hasPermission('ledger.write');
    }

    public function readLedger(User $user): bool
    {
        return $user->hasPermission('ledger.read');
    }

    public function exportCustomers(User $user): bool
    {
        return $user->hasPermission('customers.export');
    }

    public function manageReviews(User $user): bool
    {
        return $user->hasPermission('reviews.manage');
    }

    public function manageInbox(User $user): bool
    {
        return $user->hasPermission('inbox.manage');
    }

    public function manageCrmNotes(User $user): bool
    {
        return $user->hasPermission('crm_notes.write');
    }

    public function manageQuestions(User $user): bool
    {
        return $user->hasPermission('questions.manage');
    }

    public function manageAlerts(User $user): bool
    {
        return $user->hasPermission('alerts.manage');
    }

    public function manageApiKeys(User $user): bool
    {
        return $user->hasPermission('api_keys.manage');
    }

    public function manageUsers(User $user): bool
    {
        return $user->hasPermission('users.manage');
    }

    public function manageWebhooks(User $user): bool
    {
        return $user->hasPermission('webhooks.manage');
    }

    public function manageBackup(User $user): bool
    {
        return $user->hasPermission('backup.manage');
    }
}
