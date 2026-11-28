<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Order;
use App\Models\User;

final class OrderPolicy
{
    use ChecksStaffPermission;

    public function viewAny(User $user): bool
    {
        return $user->hasPermission('orders.read');
    }

    public function view(User $user, Order $order): bool
    {
        if ($user->hasPermission('orders.read')) {
            return true;
        }

        return $order->user_id !== null && $order->user_id === $user->id;
    }

    public function cancelOrReturn(User $user, Order $order): bool
    {
        return $order->user_id !== null && $order->user_id === $user->id;
    }

    public function updateTracking(User $user, Order $order): bool
    {
        return $user->hasPermission('orders.tracking');
    }

    public function updateSettlement(User $user, Order $order): bool
    {
        return $user->hasPermission('orders.settlement');
    }

    public function manageCancelReturn(User $user, Order $order): bool
    {
        return $user->hasPermission('orders.tracking') || $user->hasPermission('orders.settlement');
    }
}
