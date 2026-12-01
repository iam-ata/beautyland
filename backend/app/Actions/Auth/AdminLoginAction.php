<?php

declare(strict_types=1);

namespace App\Actions\Auth;

use App\Exceptions\DomainException;
use App\Models\User;
use App\Services\Security\AuditLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

final class AdminLoginAction
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {
    }

    /**
     * @return array{user: User, token: string, token_type: string}
     */
    public function execute(string $identity, string $password, Request $request): array
    {
        $needle = trim($identity);
        $user = User::query()
            ->where(static function ($q) use ($needle): void {
                $q->where('username', $needle)
                    ->orWhere('email', $needle)
                    ->orWhere('mobile', $needle);
            })
            ->first();

        if ($user === null || $user->password === null || ! Hash::check($password, $user->password)) {
            $this->auditLogger->record(
                actor: null,
                action: 'auth.admin_login_failed',
                targetType: 'auth',
                targetId: substr($needle, 0, 60),
                summary: 'تلاش ناموفق ورود به پنل مدیریت',
                request: $request,
            );

            throw new DomainException(
                status: 401,
                errorType: 'https://beautyland.ir/probs/invalid-credentials',
                title: 'Invalid Credentials',
                detail: 'نام کاربری یا رمز عبور اشتباه است.',
            );
        }

        if (! $user->isStaff()) {
            throw new DomainException(
                status: 403,
                errorType: 'https://beautyland.ir/probs/staff-only',
                title: 'Access Denied',
                detail: 'دسترسی به پنل مدیریت فقط برای حساب‌های کاربری همکار فعال است.',
            );
        }

        if ($request->hasSession()) {
            Auth::guard('web')->login($user);
            $request->session()->regenerate();
        }

        $permissions = $user->resolvedPermissions();
        $token = $user->createToken('admin-api', $permissions !== [] ? $permissions : ['overview'], now()->addHours(4))->plainTextToken;

        $this->auditLogger->record(
            actor: $user,
            action: 'auth.admin_login_success',
            targetType: 'user',
            targetId: (string) $user->id,
            summary: 'ورود موفق به پنل مدیریت',
            request: $request,
        );

        return [
            'user' => $user,
            'token' => $token,
            'token_type' => 'Bearer',
        ];
    }
}
