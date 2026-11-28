<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

final class UserSeeder extends Seeder
{
    public function run(): void
    {
        $rawPassword = config('beautyland.admin_initial_password');
        if (! is_string($rawPassword) || trim($rawPassword) === '') {
            if (app()->isProduction()) {
                throw new RuntimeException('ADMIN_INITIAL_PASSWORD must be set in production before seeding staff accounts.');
            }
            $rawPassword = bin2hex(random_bytes(16));
        }

        $hashedPassword = Hash::make($rawPassword);

        $staffSpecs = [
            ['username' => 'admin', 'name' => 'مدیر کل بیوتی لند', 'email' => 'admin@beautyland.ir', 'mobile' => '09120000001', 'role' => UserRole::SuperAdmin],
            ['username' => 'manager', 'name' => 'مدیر فروشگاه', 'email' => 'manager@beautyland.ir', 'mobile' => '09120000002', 'role' => UserRole::StoreManager],
            ['username' => 'fulfillment', 'name' => 'مسئول ارسال', 'email' => 'fulfillment@beautyland.ir', 'mobile' => '09120000003', 'role' => UserRole::FulfillmentOperator],
            ['username' => 'accountant', 'name' => 'حسابدار ارشد', 'email' => 'accountant@beautyland.ir', 'mobile' => '09120000004', 'role' => UserRole::Accountant],
            ['username' => 'editor', 'name' => 'دبیر محتوا و سئو', 'email' => 'editor@beautyland.ir', 'mobile' => '09120000005', 'role' => UserRole::ContentEditor],
            ['username' => 'support', 'name' => 'پشتیبان مشتریان', 'email' => 'support@beautyland.ir', 'mobile' => '09120000006', 'role' => UserRole::SupportAgent],
        ];

        foreach ($staffSpecs as $spec) {
            $user = User::query()->where('username', $spec['username'])->first() ?? new User();
            $user->external_id = 'usr-'.$spec['username'];
            $user->name = $spec['name'];
            $user->email = $spec['email'];
            $user->username = $spec['username'];
            $user->mobile = $spec['mobile'];
            $user->password = $hashedPassword;
            $user->role = $spec['role'];
            $user->status = 'active';
            $user->save();
        }

        $customers = [
            [
                'external_id' => 'cust-sara',
                'name' => 'سارا محمدی',
                'mobile' => '09123456789',
                'email' => 'sara@example.com',
                'skin_type' => 'مختلط و حساس',
                'city' => 'تهران',
                'address' => 'تهران، زعفرانیه، خیابان مقدس اردبیلی، پلاک ۲۴',
            ],
            [
                'external_id' => 'cust-niloofar',
                'name' => 'نیلوفر کاظمی',
                'mobile' => '09121112233',
                'email' => 'niloofar@example.com',
                'skin_type' => 'خشک',
                'city' => 'اصفهان',
                'address' => 'اصفهان، خیابان چهارباغ بالا، پلاک ۱۱۸',
            ],
        ];

        foreach ($customers as $c) {
            $cust = User::query()->where('mobile', $c['mobile'])->first() ?? new User();
            $cust->external_id = $c['external_id'];
            $cust->name = $c['name'];
            $cust->mobile = $c['mobile'];
            $cust->email = $c['email'];
            $cust->role = UserRole::Customer;
            $cust->status = 'active';
            $cust->skin_type = $c['skin_type'];
            $cust->city = $c['city'];
            $cust->address = $c['address'];
            $cust->save();

            UserAddress::query()->updateOrCreate(
                ['user_id' => $cust->id, 'label' => 'منزل'],
                [
                    'external_id' => 'addr-'.$cust->id.'-home',
                    'full_name' => $c['name'],
                    'mobile' => $c['mobile'],
                    'province' => $c['city'] === 'تهران' ? 'تهران' : 'اصفهان',
                    'city' => $c['city'],
                    'address' => $c['address'],
                    'postal_code' => '1988812345',
                    'is_default' => true,
                ]
            );
        }
    }
}
