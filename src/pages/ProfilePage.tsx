import React, { useEffect, useState } from 'react';
import {
  LayoutGrid,
  ShoppingCart,
  Heart,
  Settings,
  ArrowLeft,
  ArrowRight,
  LogOut,
  Trash2,
  User,
  Package,
  Truck,
  Check,
  ShoppingBag,
  ListChecks,
  PackageCheck,
  Clock,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useWishlistStore } from '@/stores/useWishlistStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useCartStore } from '@/stores/useCartStore';
import { useToastStore } from '@/stores/useToastStore';
import { useRouter } from '@/context/RouterContext';
import { RecentlyViewedStrip } from '@/components/product/RecentlyViewedStrip';
import { LoginPage } from './LoginPage';
import { formatToman, toFa } from '@/utils/formatters';
import { normalizeMobileNumber, scopeOrdersForUser } from '@/utils/storefrontHelpers';
import { toLatinDigits } from '@/utils/validation';
import { isEntityPublished } from '@/services/scheduler';
import { isApiEnabled } from '@/services/apiClient';
import { OrderCustomerRequest } from '@/types';

type TabKey = 'dashboard' | 'orders' | 'wishlist' | 'addresses' | 'edit';

interface MockOrder {
  id: string;
  rawId: string;
  date: string;
  itemsCount: number;
  status: 'processing' | 'shipping' | 'completed' | 'cancelled';
  statusLabel: string;
  total: number;
  subtotal: number;
  shippingCost: number;
  shippingMethod: string;
  trackingCode?: string;
  customerRequest?: OrderCustomerRequest;
  thumbs: string[];
  items: {
    id: string;
    title: string;
    volume: string;
    color: string;
    qty: number;
    price: number;
    img: string;
  }[];
}

export const ProfilePage: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout, updateUser } = useAuthStore();
  const { wishlistIds, toggleWishlist } = useWishlistStore();
  const {
    products,
    orders: storeOrders,
    cms,
    managedUsers,
    savedAddresses,
    upsertSavedAddress,
    deleteSavedAddress,
    submitOrderCancelReturnRequest,
  } = useStorefrontStore();
  const sp = cms.shopPages;
  const { addItem } = useCartStore();
  const { showToast } = useToastStore();
  const { queryParams, navigate } = useRouter();

  const initialTab = (queryParams.get('tab') as TabKey) || 'dashboard';
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(() => queryParams.get('order'));
  useEffect(() => {
    setActiveTab(initialTab);
    setSelectedOrderId(queryParams.get('order'));
  }, [queryParams, initialTab]);
  const [savedBanner, setSavedBanner] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelType, setCancelType] = useState<'cancel' | 'return'>('cancel');
  const [addrLabel, setAddrLabel] = useState('');
  const [addrFullName, setAddrFullName] = useState(user?.name || '');
  const [addrMobile, setAddrMobile] = useState(user?.mobile || '');
  const [addrProvince, setAddrProvince] = useState('');
  const [addrCity, setAddrCity] = useState(user?.city || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrPostal, setAddrPostal] = useState('');

  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    mobile: user?.mobile || '',
    province: '',
    city: user?.city || '',
    address: user?.address || '',
    postalCode: '',
  });

  useEffect(() => {
    if (!user) return;
    setFormData((prev) => ({
      ...prev,
      fullName: user.name || prev.fullName,
      mobile: user.mobile || prev.mobile,
      city: user.city || prev.city,
      address: user.address || prev.address,
    }));
    setAddrFullName((prev) => prev || user.name || '');
    setAddrMobile((prev) => prev || user.mobile || '');
  }, [user]);

  const isSuspended = Boolean(
    user?.mobile &&
      (managedUsers || []).some(
        (u) =>
          normalizeMobileNumber(u.mobile) === normalizeMobileNumber(user.mobile) &&
          u.status === 'suspended'
      )
  );

  useEffect(() => {
    if (isAuthenticated && isSuspended) {
      logout();
      showToast('حساب کاربری شما توسط مدیریت مسدود شده است.', 'error');
    }
  }, [isAuthenticated, isSuspended, logout, showToast]);

  if (!isAuthenticated || !user || isSuspended) {
    return <LoginPage />;
  }

  const userAddresses = (savedAddresses || []).filter(
    (a) => normalizeMobileNumber(a.ownerMobile) === normalizeMobileNumber(user.mobile)
  );

  const userOrders = isApiEnabled()
    ? storeOrders.filter((order) => order.userId === user.id)
    : scopeOrdersForUser(storeOrders, user.mobile);
  const orders: MockOrder[] = userOrders.map((ord) => {
    const mappedStatus: MockOrder['status'] =
      ord.status === 'delivered'
        ? 'completed'
        : ord.status === 'shipped'
        ? 'shipping'
        : ord.status === 'cancelled' || ord.status === 'returned'
        ? 'cancelled'
        : 'processing';
    const statusLabel =
      ord.status === 'delivered'
        ? 'تکمیل شده'
        : ord.status === 'shipped'
        ? 'در حال ارسال'
        : ord.status === 'cancelled'
        ? 'لغو شده'
        : ord.status === 'returned'
        ? 'مرجوع شده'
        : 'در حال آماده‌سازی';

    const itemsSubtotal = ord.items.reduce((acc, i) => acc + i.unitPrice * i.qty, 0);

    return {
      id: ord.orderNumber,
      rawId: ord.id,
      date: ord.createdAt,
      itemsCount: ord.items.reduce((acc, i) => acc + i.qty, 0),
      status: mappedStatus,
      statusLabel,
      total: ord.total,
      subtotal: ord.subtotal || itemsSubtotal,
      shippingCost: ord.shippingCost,
      shippingMethod: ord.shippingTitle || (ord.shippingMethod === 'tipax' ? 'تیپاکس' : 'پست پیشتاز'),
      trackingCode: ord.trackingCode,
      customerRequest: ord.customerRequest,
      thumbs: ord.items.map((i) => i.thumbnail),
      items: ord.items.map((i, idx) => ({
        id: i.productId || `item-${idx}`,
        title: i.title,
        volume: i.volumeSize || 'استاندارد',
        color: i.shadeName || '-',
        qty: i.qty,
        price: i.unitPrice,
        img: i.thumbnail,
      })),
    };
  });

  const wishlistProducts = products.filter(
    (p) => wishlistIds.includes(p.id) && isEntityPublished(p)
  );
  const detailOrder = orders.find((o) => o.id === selectedOrderId || o.rawId === selectedOrderId) || null;

  const processingCount = orders.filter((o) => o.status === 'processing' || o.status === 'shipping').length;
  const completedCount = orders.filter((o) => o.status === 'completed').length;

  const navItems: { id: TabKey; label: string; icon: React.ElementType }[] = [
    { id: 'dashboard', label: 'داشبورد', icon: LayoutGrid },
    { id: 'orders', label: 'سفارش‌های من', icon: ShoppingCart },
    { id: 'wishlist', label: 'علاقه‌مندی‌ها', icon: Heart },
    { id: 'addresses', label: 'دفترچه آدرس‌ها', icon: MapPin },
    { id: 'edit', label: 'تغییر اطلاعات کاربری', icon: Settings },
  ];

  const activeLabel = detailOrder
    ? `جزئیات سفارش شماره ${detailOrder.id}`
    : navItems.find((n) => n.id === activeTab)?.label || 'داشبورد';

  const statusPillStyle = (st: MockOrder['status']) => {
    if (st === 'completed') return 'bg-[#E3F9EE] text-[#0C915B]';
    if (st === 'shipping' || st === 'processing') return 'bg-[#FCEFD9] text-[#A66D24]';
    return 'bg-[#FDE8EC] text-[#D83A52]';
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.fullName.trim().length < 2) {
      showToast('نام و نام خانوادگی معتبر (حداقل ۲ کاراکتر) وارد کنید.', 'warning');
      return;
    }
    try {
      await updateUser({
        name: formData.fullName.trim(),
        mobile: formData.mobile,
        city: formData.city.trim(),
        address: formData.address.trim(),
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } catch {
      // Toast already emitted by updateUser
    }
  };

  const handleReorder = (ord: MockOrder) => {
    let added = 0;
    ord.items.forEach((it) => {
      const prod = products.find((p) => p.id === it.id || p.title === it.title);
      if (prod && isEntityPublished(prod)) {
        addItem(prod, it.qty);
        added += 1;
      }
    });
    if (added > 0) {
      navigate('/cart');
    } else {
      navigate('/shop');
    }
  };

  const nameParts = user.name.trim().split(/\s+/);
  const firstName = nameParts[0] || user.name;
  const lastName = nameParts.slice(1).join(' ') || '-';

  return (
    /* Standalone Account Dashboard matching High fidelity - account - * across Desktop, Tablet, Mobile */
    <div className="min-h-screen bg-[#FCFAF8] px-4 md:px-7 py-6 md:py-9 text-right">
      <div className="max-w-[1180px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Right Navigation Sidebar Card */}
        <aside className="md:col-span-4 lg:col-span-3 bg-white rounded-[20px] border border-[#EFEAEF] p-5 sm:p-6 space-y-6">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="block text-center"
          >
            <img
              src={cms.logoUrl || '/dow-assets/logo.png'}
              alt={cms.siteName}
              className="w-[100px] h-auto mx-auto object-contain"
            />
          </a>

          {/* Welcome User Row with Dark Circle Avatar on Right */}
          <div className="flex items-center gap-3 text-right pt-1">
            <div className="w-10 h-10 rounded-full bg-[#2B2829] text-white flex items-center justify-center flex-shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs sm:text-[13px] font-black text-[#171517] truncate">
                سلام، {user.name} عزیز
              </p>
              <p className="text-[11px] text-[#8E878A]">
                به پنل کاربری خود خوش آمدید
              </p>
            </div>
          </div>

          {/* Nav Buttons */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSelectedOrderId(null);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-[10px] text-xs font-bold flex items-center gap-2.5 transition-colors ${
                    isActive
                      ? 'bg-[#E24F97] text-white shadow-[0_6px_16px_rgba(226,79,151,0.2)]'
                      : 'text-[#4B4649] hover:bg-[#FAF7F8] hover:text-[#171517]'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="w-full px-3.5 py-2.5 rounded-[10px] text-xs font-extrabold bg-[#FFF0F7] text-[#9E1E5D] hover:bg-[#C03479] hover:text-white flex items-center gap-2.5 transition-colors"
              >
                <LayoutGrid className="w-4 h-4 flex-shrink-0" />
                <span>ورود به پنل مدیریت</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="w-full px-3.5 py-2.5 rounded-[10px] text-xs font-bold text-[#4B4649] hover:bg-[#FAF7F8] hover:text-[#171517] flex items-center gap-2.5 transition-colors"
            >
              <ArrowRight className="w-4 h-4 flex-shrink-0" />
              <span>بازگشت به فروشگاه</span>
            </button>
          </nav>

          {/* Soft Pink Logout Pill */}
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full py-2.5 rounded-[10px] bg-[#FCEEF1] hover:bg-[#FADBE2] text-[#D8456A] text-xs font-extrabold flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج از حساب</span>
          </button>
        </aside>

        {/* Left Main Workspace Panel */}
        <main className="md:col-span-8 lg:col-span-9 bg-white rounded-[20px] border border-[#EFEAEF] p-5 sm:p-8 space-y-6">
          {/* Breadcrumb + Page Title (with invoice button in detail mode) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2">
              <nav className="flex items-center gap-1.5 text-[11px] text-[#8E878A]">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="hover:text-[#C03479]"
                >
                  خانه
                </button>
                <span>‹</span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('dashboard');
                    setSelectedOrderId(null);
                  }}
                  className="hover:text-[#C03479]"
                >
                  حساب کاربری
                </button>
                <span>‹</span>
                <span className="text-[#171517] font-bold">
                  {detailOrder ? 'سفارش‌های من' : activeLabel}
                </span>
              </nav>
              <h1 className="text-sm sm:text-base font-black text-[#171517]">
                {activeLabel}
              </h1>
            </div>

            {activeTab === 'orders' && detailOrder && (
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 h-9 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white text-xs font-bold transition-colors"
              >
                مشاهده فاکتور
              </button>
            )}
          </div>

          {/* Tab 1: Dashboard Overview (account - dashboard.png) */}
          {activeTab === 'dashboard' && (
            <div className="space-y-7 animate-fadeIn">
              {/* 3 KPI Stat Cards: Desktop 3-across row | Mobile asymmetric 2x2 mosaic (completed tall on left) */}
              <div className="grid grid-cols-2 grid-rows-2 sm:grid-cols-3 sm:grid-rows-1 gap-3 sm:gap-4">
                {/* Processing Orders (Top-right on mobile, middle on desktop) */}
                <div className="sm:order-2 bg-[#FCF8F3] border-r-[3px] border-r-[#A66D24] rounded-[12px] p-3.5 sm:p-4 flex items-center justify-between gap-2">
                  <div className="space-y-1">
                    <span className="block text-sm font-black text-[#171517]">
                      {toFa(processingCount)} سفارش
                    </span>
                    <span className="block text-[11px] text-[#7A7477]">
                      در حال آماده‌سازی
                    </span>
                  </div>
                  <Clock className="w-7 h-7 sm:w-8 sm:h-8 text-[#92622B] stroke-[1.6] flex-shrink-0" />
                </div>

                {/* Total Orders (Bottom-right on mobile, first/rightmost on desktop) */}
                <div className="sm:order-1 bg-[#F2F8FD] border-r-[3px] border-r-[#2E68C6] rounded-[12px] p-3.5 sm:p-4 flex items-center justify-between gap-2">
                  <div className="space-y-1">
                    <span className="block text-sm font-black text-[#171517]">
                      {toFa(orders.length)} سفارش
                    </span>
                    <span className="block text-[11px] text-[#7A7477]">
                      کل سفارش‌ها
                    </span>
                  </div>
                  <ListChecks className="w-7 h-7 sm:w-8 sm:h-8 text-[#1E4F9E] stroke-[1.6] flex-shrink-0" />
                </div>

                {/* Completed Orders (Tall 2-row card on Left on mobile, leftmost on desktop) */}
                <div className="col-start-2 row-start-1 row-span-2 sm:col-start-auto sm:row-start-auto sm:row-span-1 sm:order-3 bg-[#F1FAF5] border-r-[3px] border-r-[#0E8F5B] rounded-[12px] p-3.5 sm:p-4 flex flex-col sm:flex-row items-center justify-center sm:justify-between text-center sm:text-right gap-2">
                  <PackageCheck className="w-8 h-8 text-[#0C8252] stroke-[1.6] flex-shrink-0 sm:order-2" />
                  <div className="space-y-1 sm:order-1">
                    <span className="block text-sm font-black text-[#171517]">
                      {toFa(completedCount)} سفارش
                    </span>
                    <span className="block text-[11px] text-[#7A7477]">
                      تکمیل شده
                    </span>
                  </div>
                </div>
              </div>

              {/* Pink Promotional Banner with Protruding Makeup Kit Cutout on Left */}
              <div className="relative rounded-[18px] bg-gradient-to-l from-[#DE3B87] via-[#C62E77] to-[#981D5B] text-white px-5 sm:px-6 lg:px-8 py-5 sm:py-6 mt-5 sm:mt-4 flex flex-col-reverse sm:flex-row items-center justify-between gap-3 sm:gap-4 overflow-visible">
                <div className="space-y-2.5 text-center sm:text-right flex-1 min-w-0">
                  <h2 className="text-sm sm:text-base font-black">
                    {sp.profileBannerTitle || 'زیبایی با انتخابی مطمئن!'}
                  </h2>
                  <p className="text-xs text-[#FFF0F7]/90 leading-relaxed">
                    {sp.profileBannerSubtitle || 'محصولات اورجینال مورد علاقه خود را کشف کنید.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/shop')}
                    className="mt-1 inline-flex items-center gap-2 px-4 h-9 rounded-[10px] bg-white text-[#171517] hover:text-[#C03479] text-xs font-extrabold transition-colors"
                  >
                    <span>{sp.profileBannerCta || 'مشاهده محصولات'}</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                <img
                  src={sp.profileBannerImage || '/dow-assets/account-banner.webp'}
                  alt=""
                  className="-mt-11 sm:-my-7 lg:-my-8 w-44 sm:w-40 lg:w-52 h-auto object-contain flex-shrink-0 drop-shadow-[0_14px_20px_rgba(0,0,0,0.42)] select-none"
                />
              </div>

              {/* Quick Info Summary (Flat #F5F4F5 Card, no border) */}
              <div className="space-y-3">
                <h2 className="text-xs sm:text-sm font-extrabold text-[#171517]">
                  اطلاعات کاربری
                </h2>
                <div className="bg-[#F5F4F5] rounded-[12px] px-5 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="text-[11px] text-[#8E878A] block">نام</span>
                    <strong className="text-[#171517] font-bold">{firstName}</strong>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-[#8E878A] block">
                      نام خانوادگی
                    </span>
                    <strong className="text-[#171517] font-bold">{lastName}</strong>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-[#8E878A] block">
                      شماره تماس
                    </span>
                    <strong dir="ltr" className="text-[#171517] font-mono inline-block">
                      {user.mobile}
                    </strong>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-[#8E878A] block">ایمیل</span>
                    <strong className="text-[#171517] font-bold">
                      {user.email || '-'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Recent Orders Preview (Flat borderless rows with dashed divider) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs sm:text-sm font-extrabold text-[#171517]">
                    سفارش‌های اخیر من
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-bold text-[#7A7477] hover:text-[#C03479]"
                  >
                    مشاهده همه
                  </button>
                </div>

                <div className="divide-y divide-dashed divide-[#DFD8DC]">
                  {orders.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#7A7477]">
                      {sp.profileEmptyOrdersText || 'هنوز سفارشی با شماره موبایل شما ثبت نشده است.'}
                    </div>
                  ) : (
                    orders.slice(0, 2).map((ord) => (
                    <div
                      key={ord.id}
                      onClick={() => {
                        setActiveTab('orders');
                        setSelectedOrderId(ord.id);
                      }}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF9FA] px-2 -mx-2 rounded-lg transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          {ord.thumbs.slice(0, 2).map((thumb, idx) => (
                            <div
                              key={idx}
                              className="w-11 h-11 rounded-lg bg-[#F8F8F8] p-1 flex items-center justify-center"
                            >
                              <img
                                src={thumb}
                                alt=""
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                          ))}
                        </div>
                        <div className="space-y-0.5 text-xs">
                          <p className="font-extrabold text-[#171517]">
                            شماره سفارش: {ord.id}
                          </p>
                          <p className="text-[11px] text-[#8E878A]">
                            {ord.date} • {toFa(ord.itemsCount)} مورد
                          </p>
                        </div>
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold ${statusPillStyle(
                          ord.status
                        )}`}
                      >
                        {ord.statusLabel}
                      </span>

                      <div className="text-left text-xs">
                        <strong className="block font-black text-[#171517]">
                          {formatToman(ord.total)}
                        </strong>
                        <span className="text-[10px] text-[#8E878A]">
                          مبلغ پرداخت شده
                        </span>
                      </div>
                    </div>
                    ))
                  )}
                </div>
              </div>

              <RecentlyViewedStrip />
            </div>
          )}

          {/* Tab 2: My Orders List (account - orders.png) */}
          {activeTab === 'orders' && !detailOrder && (
            <div className="space-y-4 animate-fadeIn">
              {orders.length === 0 ? (
                <div className="p-10 text-center text-xs text-[#7A7477]">
                  {sp.profileEmptyOrdersText || 'هنوز سفارشی ثبت نکرده‌اید.'}
                </div>
              ) : (
                orders.map((ord) => (
                <div
                  key={ord.id}
                  className="bg-[#F5F4F5] rounded-[14px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex items-center gap-1.5">
                      {ord.thumbs.slice(0, 2).map((t, i) => (
                        <div
                          key={i}
                          className="w-16 h-16 rounded-[10px] bg-white p-1.5 flex items-center justify-center"
                        >
                          <img
                            src={t}
                            alt=""
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <p className="font-extrabold text-[#171517]">
                        شماره سفارش: {ord.id}
                      </p>
                      <p className="text-[11px] text-[#8E878A]">{ord.date}</p>
                      <div className="flex items-center gap-2 pt-0.5">
                        <span className="text-[11px] text-[#7A7477]">
                          وضعیت سفارش:
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusPillStyle(
                            ord.status
                          )}`}
                        >
                          {ord.statusLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-stretch sm:items-end gap-3">
                    <div className="text-right sm:text-left">
                      <strong className="block text-sm font-black text-[#171517]">
                        {formatToman(ord.total)}
                      </strong>
                      <span className="text-[10px] text-[#8E878A]">
                        مبلغ پرداخت شده
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(ord.id)}
                        className="flex-1 sm:flex-none px-4 h-9 rounded-[10px] bg-white border border-[#C03479] hover:bg-[#FFF5FA] text-xs font-bold text-[#C03479] transition-colors whitespace-nowrap"
                      >
                        مشاهده فاکتور
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(ord.id)}
                        className="flex-1 sm:flex-none px-4 h-9 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        جزئیات بیشتر
                      </button>
                    </div>
                  </div>
                </div>
                ))
              )}
            </div>
          )}

          {/* Single Order Detail View (account - order detaile.png) */}
          {activeTab === 'orders' && detailOrder && (
            <div className="space-y-6 animate-fadeIn">
              {/* 3-Circle Order Progress Tracker */}
              <div className="flex items-center justify-between gap-2 sm:gap-4 px-2 sm:px-6 py-2">
                {[
                  { label: 'در حال آماده‌سازی', done: true, icon: Package },
                  {
                    label: 'در حال ارسال',
                    done: detailOrder.status === 'shipping' || detailOrder.status === 'completed',
                    icon: Truck,
                  },
                  {
                    label: 'تکمیل شده',
                    done: detailOrder.status === 'completed',
                    icon: ShoppingBag,
                  },
                ].map((stepItem, idx, arr) => {
                  const Icon = stepItem.icon;
                  return (
                    <React.Fragment key={stepItem.label}>
                      <div className="flex flex-col items-center gap-2 text-center flex-shrink-0">
                        <div
                          className={`w-11 h-11 rounded-full flex items-center justify-center ${
                            stepItem.done
                              ? 'bg-[#E7F8F0] text-[#08794C]'
                              : 'bg-[#E6E4E5] text-[#7A7477]'
                          }`}
                        >
                          <Icon className="w-5 h-5 stroke-[1.8]" />
                        </div>
                        <span
                          className={`text-xs font-bold whitespace-nowrap ${
                            stepItem.done ? 'text-[#08794C]' : 'text-[#595452]'
                          }`}
                        >
                          {stepItem.label}
                        </span>
                      </div>
                      {idx < arr.length - 1 && (
                        <div
                          className={`flex-1 h-[2px] -mt-6 rounded-full ${
                            stepItem.done ? 'bg-[#08794C]' : 'bg-[#DFDADD]'
                          }`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Order Items Table with #9E1E5D Header + Outer #C03479 Border */}
              <div className="rounded-[16px] border border-[#C03479] overflow-hidden bg-white">
                <div className="bg-[#9E1E5D] text-white px-5 py-3 text-center text-xs sm:text-sm font-extrabold">
                  محتوای سفارش
                </div>

                <div className="divide-y divide-[#EFEAEF] px-5">
                  {detailOrder.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="py-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-16 rounded-[10px] bg-[#F8F8F8] p-1.5 flex items-center justify-center flex-shrink-0">
                          <img
                            src={item.img}
                            alt={item.title}
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <div className="space-y-1 text-xs">
                          <p className="font-extrabold text-[#171517]">
                            {item.title}
                          </p>
                          <div className="space-y-0.5 text-[11px] text-[#7A7477]">
                            <p>تعداد: {toFa(item.qty)} عدد</p>
                            <p>حجم: {item.volume}</p>
                            <p className="flex items-center gap-1.5">
                              <span>رنگ:</span>
                              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#C97C3A]" />
                              <span>{item.color}</span>
                            </p>
                          </div>
                        </div>
                      </div>

                      <strong className="text-xs sm:text-sm font-black text-[#171517] whitespace-nowrap">
                        {formatToman(item.price)}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Order & Receiver Meta Blocks (Flat #F5F4F5, no borders) */}
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#171517]">
                    اطلاعات سفارش
                  </h3>
                  <div className="bg-[#F5F4F5] rounded-[14px] p-5 space-y-3 text-xs">
                    <div className="flex justify-between gap-4">
                      <span className="text-[#7A7477]">شماره سفارش:</span>
                      <strong className="font-mono text-[#171517]">{detailOrder.id}</strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#7A7477]">تاریخ سفارش:</span>
                      <strong className="text-[#171517]">{detailOrder.date}</strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#7A7477]">شیوه ارسال:</span>
                      <strong className="text-[#171517]">{detailOrder.shippingMethod}</strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#7A7477]">شیوه پرداخت:</span>
                      <strong className="text-[#171517]">پرداخت آنلاین (درگاه به پرداخت)</strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#7A7477]">مجموع قیمت محصولات:</span>
                      <strong className="text-[#171517]">{formatToman(detailOrder.subtotal)}</strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#7A7477]">هزینه ارسال:</span>
                      <strong className="text-[#171517]">{formatToman(detailOrder.shippingCost)}</strong>
                    </div>
                    <div className="flex justify-between gap-4 pt-2 border-t border-[#E5DDE1]">
                      <span className="text-[#171517] font-bold">مبلغ پرداخت‌شده:</span>
                      <strong className="text-sm font-black text-[#171517]">
                        {formatToman(detailOrder.total)}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#171517]">
                    اطلاعات تحویل گیرنده
                  </h3>
                  <div className="bg-[#F5F4F5] rounded-[14px] p-5 space-y-3 text-xs">
                    <div className="flex justify-between gap-4">
                      <span className="text-[#7A7477]">نام و نام خانوادگی:</span>
                      <strong className="text-[#171517]">{user.name}</strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#7A7477]">شماره تماس:</span>
                      <strong dir="ltr" className="font-mono text-[#171517]">
                        {user.mobile}
                      </strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#7A7477] flex-shrink-0">آدرس:</span>
                      <strong className="text-left text-[#171517]">
                        {user.address || formData.address}
                      </strong>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#7A7477]">کد پستی:</span>
                      <strong dir="ltr" className="font-mono text-[#171517]">
                        {formData.postalCode}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Customer Cancel / Return Request Card */}
              <div className="rounded-[14px] border border-[#EAE2E6] bg-[#FAF7F8] p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#171517] flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-[#9E1E5D]" aria-hidden="true" />
                    <span>درخواست لغو یا مرجوعی سفارش</span>
                  </strong>
                  {detailOrder.customerRequest && (
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E5DDE1] font-bold text-[#9E1E5D]">
                      {detailOrder.customerRequest.status === 'approved'
                        ? 'تاییدشده'
                        : detailOrder.customerRequest.status === 'rejected'
                        ? 'ردشده'
                        : 'منتظر بررسی مدیریت'}
                    </span>
                  )}
                </div>

                {detailOrder.customerRequest ? (
                  <div className="space-y-1.5 bg-white p-3 rounded-[10px] border border-[#EFEAEF]">
                    <p className="font-bold text-[#171517]">
                      نوع درخواست:{' '}
                      {detailOrder.customerRequest.type === 'cancel' ? 'لغو سفارش' : 'مرجوعی کالا'}
                    </p>
                    <p className="text-[#595452]">توضیح شما: {detailOrder.customerRequest.reason}</p>
                    {detailOrder.customerRequest.adminResponse && (
                      <p className="text-[#08794C] font-bold">
                        پاسخ فروشگاه: {detailOrder.customerRequest.adminResponse}
                      </p>
                    )}
                  </div>
                ) : detailOrder.status !== 'cancelled' ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!cancelReason.trim()) return;
                      submitOrderCancelReturnRequest(
                        detailOrder.rawId,
                        detailOrder.status === 'completed' ? 'return' : cancelType,
                        cancelReason
                      );
                      setCancelReason('');
                      showToast('درخواست شما ثبت و برای پشتیبانی ارسال شد.', 'success');
                    }}
                    className="space-y-2.5"
                  >
                    <div className="flex flex-wrap gap-2">
                      <select
                        aria-label="نوع درخواست"
                        value={detailOrder.status === 'completed' ? 'return' : cancelType}
                        onChange={(e) => setCancelType(e.target.value as 'cancel' | 'return')}
                        className="h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-2.5 font-bold"
                      >
                        <option value="cancel">درخواست لغو پیش از ارسال</option>
                        <option value="return">درخواست مرجوعی کالا</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="دلیل درخواست لغو یا مرجوعی را بنویسید..."
                        className="flex-1 h-9 rounded-[8px] border border-[#E5DDE1] bg-white px-3"
                      />
                      <button
                        type="submit"
                        className="h-9 px-4 rounded-[8px] bg-[#9E1E5D] hover:bg-[#83194F] text-white font-bold"
                      >
                        ارسال درخواست
                      </button>
                    </div>
                  </form>
                ) : null}
              </div>

              {/* Bottom Reorder + Back Actions */}
              <div className="space-y-4 pt-2">
                <button
                  type="button"
                  onClick={() => handleReorder(detailOrder)}
                  className="w-full h-11 rounded-[10px] border border-[#C03479] text-[#C03479] hover:bg-[#FFF5FA] text-xs sm:text-sm font-bold transition-colors"
                >
                  سفارش مجدد
                </button>
                <div className="flex justify-start">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C03479] hover:text-[#9E1E5D]"
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>بازگشت</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Bookmarks / Wishlist (account - bookmark.png) */}
          {activeTab === 'wishlist' && (
            <div className="space-y-4 animate-fadeIn">
              {wishlistProducts.length === 0 ? (
                <div className="p-10 text-center text-xs text-[#7A7477]">
                  {sp.profileEmptyBookmarksText || 'لیست علاقه‌مندی‌های شما خالی است.'}
                </div>
              ) : (
                wishlistProducts.map((prod) => (
                  <div
                    key={prod.id}
                    className="border border-[#EFEAEF] rounded-[14px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        onClick={() => navigate(`/product/${prod.slug}`)}
                        className="w-20 h-20 rounded-[10px] bg-[#F8F8F8] p-1.5 flex items-center justify-center cursor-pointer flex-shrink-0"
                      >
                        <img
                          src={prod.thumbnail}
                          alt={prod.title}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>

                      <div className="space-y-2 text-xs">
                        <h3
                          onClick={() => navigate(`/product/${prod.slug}`)}
                          className="font-extrabold text-[#171517] hover:text-[#C03479] cursor-pointer text-xs sm:text-sm"
                        >
                          {prod.title}
                        </h3>
                        <div className="flex flex-col items-start gap-1">
                          {prod.discountPercent && prod.discountPercent > 0 ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#0C915B] text-white text-[10px] font-bold">
                              {toFa(prod.discountPercent)}٪ تخفیف
                            </span>
                          ) : null}
                          {prod.originalPrice > prod.salePrice && (
                            <span className="text-[11px] text-[#9A9497] line-through">
                              {formatToman(prod.originalPrice)}
                            </span>
                          )}
                          <strong className="text-xs sm:text-sm font-black text-[#171517]">
                            {formatToman(prod.salePrice)}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(prod.id, prod.title)}
                      className="px-4 h-9 rounded-[10px] bg-[#FCEEF1] hover:bg-[#FADBE2] text-[#D8456A] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <span>حذف از علاقه‌مندی‌ها</span>
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Tab 3.5: Saved Addresses Book */}
          {activeTab === 'addresses' && (
            <div className="space-y-5 text-xs animate-fadeIn">
              {userAddresses.length === 0 ? (
                <div className="p-8 rounded-[14px] bg-[#FAF7F8] text-center text-[#7A7477]">
                  هنوز آدرسی در دفترچه شما ذخیره نشده است. از فرم زیر یک آدرس اضافه کنید.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {userAddresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-4 rounded-[14px] border border-[#EAE2E6] bg-[#FCFAF8] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm font-black text-[#9E1E5D]">{addr.label}</strong>
                        <button
                          type="button"
                          onClick={() => {
                            deleteSavedAddress(addr.id);
                            showToast('آدرس حذف شد.', 'info');
                          }}
                          className="text-[#B91C1C] hover:underline font-bold"
                        >
                          حذف
                        </button>
                      </div>
                      <p className="font-bold text-[#171517]">
                        {addr.fullName} • {addr.mobile}
                      </p>
                      <p className="text-[#595452] leading-relaxed">
                        {addr.province}، {addr.city} — {addr.address}
                      </p>
                      <p dir="ltr" className="text-[11px] text-[#7A7477] text-left">
                        کد پستی: {addr.postalCode}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const normalizedPostal = toLatinDigits(addrPostal).replace(/\D/g, '').slice(0, 10);
                  const normalizedPhone = normalizeMobileNumber(addrMobile || user.mobile);
                  if (!addrLabel.trim()) {
                    showToast('عنوان آدرس (مثلاً منزل یا محل کار) را وارد کنید.', 'warning');
                    return;
                  }
                  if ((addrFullName.trim() || user.name).length < 2 || !/^09\d{9}$/.test(normalizedPhone)) {
                    showToast('نام گیرنده و شماره موبایل معتبر ۱۱ رقمی با ۰۹ را وارد کنید.', 'warning');
                    return;
                  }
                  if (addrProvince.trim().length < 2 || addrCity.trim().length < 2 || addrStreet.trim().length < 10) {
                    showToast('استان، شهر و نشانی دقیق پستی (حداقل ۱۰ کاراکتر) را وارد کنید.', 'warning');
                    return;
                  }
                  if (!/^\d{10}$/.test(normalizedPostal) || /^(\d)\1{9}$/.test(normalizedPostal) || normalizedPostal === '0000000000' || normalizedPostal === '1234567890') {
                    showToast('کد پستی باید ۱۰ رقم معتبر (غیرتکراری و غیرفرضی) باشد.', 'warning');
                    return;
                  }
                  upsertSavedAddress({
                    id: `addr-${Date.now()}`,
                    ownerMobile: normalizeMobileNumber(user.mobile),
                    label: addrLabel.trim(),
                    fullName: addrFullName.trim() || user.name,
                    mobile: normalizedPhone,
                    province: addrProvince.trim(),
                    city: addrCity.trim(),
                    address: addrStreet.trim(),
                    postalCode: normalizedPostal,
                  });
                  setAddrStreet('');
                  setAddrPostal('');
                  showToast('آدرس جدید در دفترچه آدرس‌ها ذخیره شد.', 'success');
                }}
                className="p-5 rounded-[16px] bg-[#F4F2F3] grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <h3 className="sm:col-span-2 text-sm font-black text-[#171517]">
                  افزودن آدرس جدید
                </h3>
                <input
                  type="text"
                  required
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="عنوان آدرس (مثلاً منزل، محل کار)"
                  className="h-10 rounded-[10px] bg-white px-3.5"
                />
                <input
                  type="text"
                  required
                  value={addrFullName}
                  onChange={(e) => setAddrFullName(e.target.value)}
                  placeholder="نام تحویل‌گیرنده"
                  className="h-10 rounded-[10px] bg-white px-3.5"
                />
                <input
                  type="text"
                  required
                  value={addrProvince}
                  onChange={(e) => setAddrProvince(e.target.value)}
                  placeholder="استان"
                  className="h-10 rounded-[10px] bg-white px-3.5"
                />
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="شهر"
                  className="h-10 rounded-[10px] bg-white px-3.5"
                />
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={addrMobile}
                  onChange={(e) => setAddrMobile(e.target.value)}
                  placeholder="شماره تماس"
                  className="h-10 rounded-[10px] bg-white px-3.5 text-left"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={addrPostal}
                  onChange={(e) => setAddrPostal(e.target.value)}
                  placeholder="کد پستی"
                  className="h-10 rounded-[10px] bg-white px-3.5 text-left"
                />
                <textarea
                  required
                  rows={2}
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="آدرس دقیق پستی (خیابان، کوچه، پلاک، واحد)..."
                  className="sm:col-span-2 rounded-[10px] bg-white p-3.5"
                />
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    className="h-10 px-6 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white font-bold"
                  >
                    ذخیره آدرس
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tab 4: Edit User Info (account - edit user info.png) */}
          {activeTab === 'edit' && (
            <form onSubmit={handleSaveUser} className="space-y-4 text-xs animate-fadeIn">
              <div className="bg-[#F4F2F3] rounded-[16px] p-5 sm:p-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div className="space-y-2">
                    <label className="block font-bold text-[#171517]">
                      نام و نام خانوادگی
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData({ ...formData, fullName: e.target.value })
                      }
                      className="w-full h-11 rounded-[10px] bg-white border border-transparent px-4 text-[#171517] outline-none focus:border-[#C03479] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block font-bold text-[#171517]">
                      شماره تماس
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={formData.mobile}
                      onChange={(e) =>
                        setFormData({ ...formData, mobile: e.target.value })
                      }
                      className="w-full h-11 rounded-[10px] bg-white border border-transparent px-4 text-left font-mono text-[#171517] outline-none focus:border-[#C03479] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block font-bold text-[#171517]">استان</label>
                    <input
                      type="text"
                      value={formData.province}
                      onChange={(e) =>
                        setFormData({ ...formData, province: e.target.value })
                      }
                      className="w-full h-11 rounded-[10px] bg-white border border-transparent px-4 text-[#171517] outline-none focus:border-[#C03479] transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block font-bold text-[#171517]">شهر</label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) =>
                        setFormData({ ...formData, city: e.target.value })
                      }
                      className="w-full h-11 rounded-[10px] bg-white border border-transparent px-4 text-[#171517] outline-none focus:border-[#C03479] transition-colors"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-2">
                    <label className="block font-bold text-[#171517]">
                      آدرس خود را کامل کنید
                    </label>
                    <textarea
                      rows={3}
                      value={formData.address}
                      onChange={(e) =>
                        setFormData({ ...formData, address: e.target.value })
                      }
                      className="w-full rounded-[10px] bg-white border border-transparent p-4 text-[#171517] outline-none focus:border-[#C03479] resize-none transition-colors"
                    />
                    <p className="text-[11px] text-[#7A7477]">
                      ارسال سفارش به این آدرس خواهد بود؛ آدرس را با دقت وارد کنید.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block font-bold text-[#171517]">کد پستی</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={formData.postalCode}
                      onChange={(e) =>
                        setFormData({ ...formData, postalCode: e.target.value })
                      }
                      className="w-full h-11 rounded-[10px] bg-white border border-transparent px-4 text-left font-mono text-[#171517] outline-none focus:border-[#C03479] transition-colors"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {savedBanner ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#08794C]">
                      <Check className="w-4 h-4" />
                      تغییرات با موفقیت ذخیره شد.
                    </span>
                  ) : (
                    <span />
                  )}

                  <button
                    type="submit"
                    className="px-7 h-10 rounded-[10px] bg-[#E24F97] hover:bg-[#C03479] text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    ذخیره اطلاعات
                  </button>
                </div>
              </div>
            </form>
          )}
        </main>
      </div>
    </div>
  );
};
