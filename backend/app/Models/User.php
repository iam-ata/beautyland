<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\UserRole;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property int $id
 * @property string|null $external_id
 * @property string $name
 * @property string|null $mobile
 * @property string|null $email
 * @property string|null $username
 * @property string|null $password
 * @property UserRole $role
 * @property string $status
 * @property list<string>|null $permission_overrides
 * @property string|null $skin_type
 * @property string|null $city
 * @property string|null $address
 * @property \Carbon\CarbonInterface|null $otp_last_login_at
 */
final class User extends Authenticatable
{
    use HasApiTokens;

    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory;

    use Notifiable;
    use SoftDeletes;

    /**
     * Intentionally excludes privilege fields (`role`, `status`, `permission_overrides`, `password`).
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'skin_type',
        'city',
        'address',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'otp_last_login_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'permission_overrides' => 'array',
        ];
    }

    /**
     * @return HasMany<UserAddress, $this>
     */
    public function addresses(): HasMany
    {
        return $this->hasMany(UserAddress::class);
    }

    /**
     * @return HasMany<Order, $this>
     */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    /**
     * @return HasMany<Wishlist, $this>
     */
    public function wishlistItems(): HasMany
    {
        return $this->hasMany(Wishlist::class);
    }

    /**
     * @return HasOne<Cart, $this>
     */
    public function cart(): HasOne
    {
        return $this->hasOne(Cart::class);
    }

    /**
     * @return list<string>
     */
    public function resolvedPermissions(): array
    {
        if ($this->status !== 'active' || ! $this->role->isStaff()) {
            return [];
        }

        $base = $this->role->permissions();
        $overrides = is_array($this->permission_overrides) ? $this->permission_overrides : [];

        return array_values(array_unique([...$base, ...$overrides]));
    }

    public function hasPermission(string $permission): bool
    {
        if ($this->status !== 'active') {
            return false;
        }

        if ($this->role === UserRole::SuperAdmin) {
            return true;
        }

        return in_array($permission, $this->resolvedPermissions(), true);
    }

    public function isStaff(): bool
    {
        return $this->status === 'active' && $this->role->isStaff();
    }
}
