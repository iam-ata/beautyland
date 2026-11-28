import React, { useState, useEffect } from 'react';
import { Megamenu, BrandsDropdown } from './Megamenu';
import { SearchOverlay } from './SearchOverlay';
import { MobileNavDrawer } from './MobileNavDrawer';
import { CartDrawer } from './CartDrawer';
import { useCartStore } from '@/stores/useCartStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { useRouter } from '@/context/RouterContext';
import { useAnimatedPresence } from '@/hooks/useAnimatedPresence';
import { SmartLink } from '@/components/common/SmartLink';
import { toFa } from '@/utils/formatters';

/* Exact outline SVG icons matching FILE SAMPLES/Icons & Header.png (32px, thin 1.15 stroke) */
const SearchIconSvg = () => (
  <svg
    className="w-7 h-7 md:w-[30px] md:h-[30px] stroke-current fill-none"
    viewBox="0 0 24 24"
    strokeWidth={1.15}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="11" cy="11" r="8" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

const CartIconSvg = () => (
  <svg
    className="w-7 h-7 md:w-[30px] md:h-[30px] stroke-current fill-none"
    viewBox="0 0 24 24"
    strokeWidth={1.15}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M2.5 4h2.6l2.3 11.2a1.5 1.5 0 0 0 1.5 1.2h8.9a1.5 1.5 0 0 0 1.4-1.1l1.8-6.8H6" />
    <circle cx="9.5" cy="20" r="1.3" />
    <circle cx="17.5" cy="20" r="1.3" />
  </svg>
);

const UserIconSvg = () => (
  <svg
    className="w-7 h-7 md:w-[30px] md:h-[30px] stroke-current fill-none"
    viewBox="0 0 24 24"
    strokeWidth={1.15}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="7.5" r="4" />
    <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
  </svg>
);

/* Matching the pink double-flash sparkle next to "محصولات اورجینال" in Header.png */
const OriginalBoltSvg = () => (
  <svg
    className="w-4 h-4 text-[#C03479] fill-none stroke-current flex-shrink-0"
    viewBox="0 0 24 24"
    strokeWidth={1.7}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M13 2 5 13h7l-1 9 8-11h-7l1-9Z" />
    <path d="M2 7h3M2 11h2M2 15h3" opacity="0.7" />
  </svg>
);

export const Header: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const stickyPresence = useAnimatedPresence(isScrolled, 200);

  const { getItemCount, openCart } = useCartStore();
  const { isAuthenticated, isAdmin } = useAuthStore();
  const { cms } = useStorefrontStore();
  const {
    isMobileMenuOpen,
    closeMobileMenu,
    isSearchOpen,
    openSearch,
    closeSearch,
  } = useUIStore();
  const { path, navigate } = useRouter();

  const cartItemCount = getItemCount();

  // Monitor scroll for two-mode header:
  // Top: Simple full header with centered Logo
  // Scrolled >= 130px: Compact sticky bar WITHOUT Logo (matching Header.png right variant)
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY >= 130);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const headerLinks = cms.headerNav.filter((item) => item.visible);

  const renderNavLinkButton = (item: typeof headerLinks[number]) => {
    const cleanUrl = item.url.split('?')[0];
    const isActive =
      cleanUrl === '/' ? path === '/' : path === cleanUrl || path.startsWith(`${cleanUrl}/`);
    return (
      <SmartLink
        key={item.id}
        to={item.url}
        openInNewTab={item.openInNewTab}
        className={`relative h-full flex items-center gap-1.5 text-[14px] lg:text-[15px] font-bold transition-colors whitespace-nowrap ${
          item.highlight
            ? isActive
              ? 'text-[#9E1E5D]'
              : 'text-[#C03479] hover:text-[#9E1E5D]'
            : isActive
            ? 'text-[#C03479]'
            : 'text-[#171517] hover:text-[#C03479]'
        }`}
      >
        <span>{item.label}</span>
        {item.highlight && <OriginalBoltSvg />}
        {isActive && (
          <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#C03479] rounded-full" />
        )}
      </SmartLink>
    );
  };

  const primaryLinks = headerLinks.filter((i) => !i.highlight);
  const highlightLinks = headerLinks.filter((i) => i.highlight);

  const renderNavItems = (sticky = false) => (
    <>
      {primaryLinks[0] && renderNavLinkButton(primaryLinks[0])}

      <Megamenu isSticky={sticky} />

      {primaryLinks[1] && renderNavLinkButton(primaryLinks[1])}

      <BrandsDropdown isSticky={sticky} />

      {primaryLinks.slice(2).map(renderNavLinkButton)}

      {highlightLinks.map(renderNavLinkButton)}
    </>
  );

  const handleAuthAction = () => {
    if (isAuthenticated) {
      navigate('/profile');
    } else {
      navigate('/login');
    }
  };

  return (
    <>
      {/* 1. Simple Top Header Version (WITH Logo) */}
      <header className="w-full relative z-40 bg-white">
        {/* Top Berry Announcement Strip (CMS Controlled) */}
        {cms.announcement.enabled && (
          <div
            style={{ backgroundColor: cms.announcement.bgColor || '#C03479' }}
            className="text-white text-xs sm:text-[13px] md:text-[14px] font-bold h-10 flex items-center justify-center px-4 text-center"
          >
            {cms.announcement.link ? (
              <SmartLink
                to={cms.announcement.link}
                openInNewTab={cms.announcement.openInNewTab}
                className="hover:underline underline-offset-4 cursor-pointer"
              >
                {cms.announcement.text}
              </SmartLink>
            ) : (
              <span>{cms.announcement.text}</span>
            )}
          </div>
        )}

        <div className="border-b border-[#EFEAEF]">
          <div className="figma-header-container relative">
            {/* Row 1: Search (Right), Logo (Center), Cart & Auth (Left) */}
            <div className="h-[72px] md:h-[79px] grid grid-cols-3 items-center gap-3">
              {/* Right Side: Search Trigger */}
              <div className="flex items-center justify-start gap-2">
                <button
                  type="button"
                  onClick={openSearch}
                  className="p-2 text-[#171517] hover:text-[#C03479] transition-colors flex items-center justify-center"
                  aria-label="جستجوی محصولات"
                >
                  <SearchIconSvg />
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="hidden lg:inline-flex items-center px-2.5 py-1 rounded-md bg-[#FFF0F7] border border-[#C03479]/35 text-[#9E1E5D] text-xs font-extrabold hover:bg-[#C03479] hover:text-white transition-colors"
                  >
                    پنل مدیریت
                  </button>
                )}
              </div>

              {/* Center: Exact Brand Logo */}
              <div className="flex items-center justify-center">
                <a
                  href="#/"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/');
                  }}
                  className="block cursor-pointer select-none"
                  aria-label={cms.siteName}
                >
                  <img
                    src={cms.logoUrl || '/dow-assets/logo.png'}
                    alt={cms.siteName}
                    className="w-[89px] md:w-[109px] h-auto object-contain"
                  />
                </a>
              </div>

              {/* Left Side: Cart + Account (RTL End) */}
              <div className="flex items-center justify-end gap-3 md:gap-4 text-[14px] font-bold text-[#171517]">
                {/* Cart Trigger */}
                <button
                  type="button"
                  onClick={openCart}
                  className="flex items-center gap-2 hover:text-[#C03479] transition-colors relative py-1"
                  aria-label={cms.headerUi.cartLabel}
                >
                  <div className="relative">
                    <CartIconSvg />
                    <span className="absolute -top-1 -left-1.5 bg-[#08794C] text-white text-[11px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center leading-none">
                      {toFa(cartItemCount)}
                    </span>
                  </div>
                  <span className="hidden lg:inline">{cms.headerUi.cartLabel}</span>
                </button>

                {/* Dashed Vertical Divider */}
                <span className="hidden md:block h-5 border-r border-dashed border-[#D6CFD1]" />

                {/* User Account / Login */}
                <button
                  type="button"
                  onClick={handleAuthAction}
                  className="hidden md:flex items-center gap-2 text-[#171517] hover:text-[#C03479] transition-colors py-1 whitespace-nowrap"
                >
                  <UserIconSvg />
                  <span>
                    {isAuthenticated ? cms.headerUi.profileLabel : cms.headerUi.loginLabel}
                  </span>
                </button>
              </div>
            </div>

            {/* Row 2: Centered Navigation Links (Desktop & Tablet) */}
            <nav
              aria-label="منوی اصلی"
              className="hidden md:flex items-center justify-center gap-4 md:gap-6 lg:gap-9 xl:gap-[42px] h-[46px]"
            >
              {renderNavItems(false)}
            </nav>
          </div>
        </div>
      </header>

      {/* 2. Sticky Scrolled Header Version (WITHOUT Logo — Exact Match to Header.png Right Variant) */}
      {stickyPresence.shouldRender && (
        <div
          className={`fixed top-0 inset-x-0 z-40 border-b border-[#ECE4E8] shadow-[0_8px_28px_rgba(23,21,23,0.08)] ${
            stickyPresence.isExiting
              ? 'animate-slideUpSticky pointer-events-none'
              : 'animate-slideDownSticky'
          } ${cms.rules.stickyHeaderBlur ? 'bg-white/90 backdrop-blur-md' : 'bg-white'}`}
        >
          <div className="figma-header-container h-[58px] md:h-[64px] flex items-center justify-between gap-4 relative">
            {/* Right: Search Icon (Sticky) */}
            <button
              type="button"
              onClick={openSearch}
              className="p-2 text-[#171517] hover:text-[#C03479] transition-colors flex-shrink-0"
              aria-label="جستجوی محصولات"
            >
              <SearchIconSvg />
            </button>

            {/* Center: Nav Links WITHOUT Logo */}
            <nav
              aria-label="منوی چسبان"
              className="hidden md:flex items-center justify-center gap-4 md:gap-6 lg:gap-9 h-full"
            >
              {renderNavItems(true)}
            </nav>

            {/* Left: Compact Icon-only Cart & User Icons (No Logo & No Labels matching Header.png sticky variant) */}
            <div className="flex items-center gap-3 md:gap-4 flex-shrink-0">
              <button
                type="button"
                onClick={openCart}
                className="relative p-1.5 text-[#171517] hover:text-[#C03479] transition-colors"
                aria-label={cms.headerUi.cartLabel}
                title={cms.headerUi.cartLabel}
              >
                <CartIconSvg />
                <span className="absolute -top-0.5 -left-1 bg-[#08794C] text-white text-[10px] font-bold min-w-[17px] h-[17px] px-1 rounded-full flex items-center justify-center leading-none">
                  {toFa(cartItemCount)}
                </span>
              </button>

              <span className="hidden md:block h-5 border-r border-dashed border-[#D6CFD1]" />

              <button
                type="button"
                onClick={handleAuthAction}
                className="hidden md:flex p-1.5 text-[#171517] hover:text-[#C03479] transition-colors"
                aria-label={
                  isAuthenticated ? cms.headerUi.profileLabel : cms.headerUi.loginLabel
                }
                title={
                  isAuthenticated ? cms.headerUi.profileLabel : cms.headerUi.loginLabel
                }
              >
                <UserIconSvg />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search Overlay (Comment 46) */}
      <SearchOverlay isOpen={isSearchOpen} onClose={closeSearch} />

      {/* Mobile Full-Screen Navigation Drawer (Comments 35 & 36) */}
      <MobileNavDrawer isOpen={isMobileMenuOpen} onClose={closeMobileMenu} />

      {/* Side Cart Drawer (Comments 34 & 45) */}
      <CartDrawer />
    </>
  );
};
