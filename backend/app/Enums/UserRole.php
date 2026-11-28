<?php

declare(strict_types=1);

namespace App\Enums;

enum UserRole: string
{
    case SuperAdmin = 'super_admin';
    case StoreManager = 'store_manager';
    case FulfillmentOperator = 'fulfillment_operator';
    case Accountant = 'accountant';
    case ContentEditor = 'content_editor';
    case SupportAgent = 'support_agent';
    case Customer = 'customer';

    public function isStaff(): bool
    {
        return $this !== self::Customer;
    }

    /**
     * @return list<string>
     */
    public function permissions(): array
    {
        return match ($this) {
            self::SuperAdmin => [
                'overview',
                'catalog.read', 'catalog.write', 'catalog.bulk',
                'categories.write', 'brands.write', 'quiz.write',
                'orders.read', 'orders.tracking', 'orders.settlement',
                'coupons.manage',
                'ledger.read', 'ledger.write', 'accounting.read', 'customers.export',
                'posts.manage', 'pages.manage', 'cta.manage', 'media.manage',
                'cms.manage', 'seo.manage', 'forms.manage',
                'reviews.manage', 'inbox.manage', 'crm_notes.write',
                'questions.manage', 'alerts.manage',
                'gateways.manage', 'shipping.manage', 'sms.manage', 'webhooks.manage',
                'api_keys.manage', 'users.manage', 'audit.read', 'backup.manage', 'rules.manage',
            ],
            self::StoreManager => [
                'overview',
                'catalog.read', 'catalog.write', 'catalog.bulk',
                'categories.write', 'brands.write', 'quiz.write',
                'coupons.manage', 'questions.manage', 'alerts.manage',
            ],
            self::FulfillmentOperator => [
                'overview',
                'orders.read', 'orders.tracking', 'shipping.read',
            ],
            self::Accountant => [
                'overview',
                'orders.read', 'orders.settlement',
                'ledger.read', 'ledger.write', 'accounting.read', 'customers.export',
            ],
            self::ContentEditor => [
                'overview',
                'posts.manage', 'pages.manage', 'cta.manage', 'media.manage',
                'cms.manage', 'seo.manage', 'forms.manage',
            ],
            self::SupportAgent => [
                'overview',
                'reviews.manage', 'inbox.manage', 'crm_notes.write',
                'questions.manage', 'alerts.manage', 'forms.manage',
            ],
            self::Customer => [],
        };
    }
}
