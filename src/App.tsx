import React, { Suspense, lazy } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ToastContainer } from '@/components/layout/ToastContainer';
import { HomePage } from '@/pages/HomePage';
import { ShopPage } from '@/pages/ShopPage';
import { ProductDetailPage } from '@/pages/ProductDetailPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { OrderSuccessPage } from '@/pages/OrderSuccessPage';
import { BrandsPage } from '@/pages/BrandsPage';
import { BlogPage } from '@/pages/BlogPage';
import { BlogPostPage } from '@/pages/BlogPostPage';
import { AboutPage } from '@/pages/AboutPage';
import { ContactPage } from '@/pages/ContactPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { LoginPage } from '@/pages/LoginPage';
import { OriginalProductsPage } from '@/pages/OriginalProductsPage';
import { RoutinePage } from '@/pages/RoutinePage';
import { CustomCmsPage } from '@/pages/CustomCmsPage';
import { TrackOrderPage } from '@/pages/TrackOrderPage';
import { ComparePage } from '@/pages/ComparePage';
import { FormPage } from '@/pages/FormPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ProductCompareTray } from '@/components/product/ProductCompareTray';
import { SeoHeadManager } from '@/components/seo/SeoHeadManager';
import { StorefrontOverlayManager } from '@/components/layout/StorefrontOverlayManager';
import { useRouter } from '@/context/RouterContext';

const AdminPage = lazy(() =>
  import('@/pages/AdminPage').then((mod) => ({ default: mod.AdminPage }))
);

export const App: React.FC = () => {
  const { path } = useRouter();

  // Standalone Figma & Admin screens without storefront header/footer chrome
  const isStandaloneScreen =
    path === '/login' ||
    path.startsWith('/order-success') ||
    path === '/profile' ||
    path === '/admin' ||
    path.startsWith('/admin/');

  const renderCurrentPage = () => {
    if (path === '/admin' || path.startsWith('/admin/')) {
      return (
        <Suspense
          fallback={
            <div
              role="status"
              className="min-h-screen bg-[#FCFAF8] flex items-center justify-center text-xs font-bold text-[#595452]"
            >
              در حال بارگذاری مرکز مدیریت بیوتی لند...
            </div>
          }
        >
          <AdminPage />
        </Suspense>
      );
    }
    if (path === '/' || path === '') {
      return <HomePage />;
    }
    if (path === '/shop' || path === '/search') {
      return <ShopPage />;
    }
    if (path.startsWith('/product/')) {
      return <ProductDetailPage />;
    }
    if (path === '/cart') {
      return <CartPage />;
    }
    if (path === '/checkout') {
      return <CheckoutPage />;
    }
    if (path.startsWith('/order-success')) {
      return <OrderSuccessPage />;
    }
    if (path === '/brands') {
      return <BrandsPage />;
    }
    if (path === '/blog') {
      return <BlogPage />;
    }
    if (path.startsWith('/blog/')) {
      return <BlogPostPage />;
    }
    if (path === '/about') {
      return <AboutPage />;
    }
    if (path === '/contact') {
      return <ContactPage />;
    }
    if (path === '/original-products') {
      return <OriginalProductsPage />;
    }
    if (path === '/routine' || path.startsWith('/routine/')) {
      return <RoutinePage />;
    }
    if (path.startsWith('/page/')) {
      return <CustomCmsPage />;
    }
    if (path.startsWith('/form/')) {
      return <FormPage />;
    }
    if (path === '/track-order') {
      return <TrackOrderPage />;
    }
    if (path === '/compare') {
      return <ComparePage />;
    }
    if (path === '/login') {
      return <LoginPage />;
    }
    if (path === '/profile') {
      return <ProfilePage />;
    }

    return <NotFoundPage />;
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#FCFAF8] font-sans selection:bg-[#FFD0E7] selection:text-[#400A27]">
      <SeoHeadManager />
      <div>
        {!isStandaloneScreen && <Header />}
        <main className={isStandaloneScreen ? undefined : "storefront-main"}>{renderCurrentPage()}</main>
      </div>

      {!isStandaloneScreen && <Footer />}
      {!isStandaloneScreen && <StorefrontOverlayManager />}
      {!isStandaloneScreen && <ProductCompareTray />}

      {/* Floating Bottom Toast Notifications (Comments 1, 32, 47) */}
      <ToastContainer />
    </div>
  );
};
