import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { prefersReducedMotion } from '@/utils/storefrontMotion';

interface NavigationOptions {
  image?: HTMLImageElement | null;
}

interface RouterContextType {
  path: string;
  navigate: (newPath: string, options?: NavigationOptions) => void;
  queryParams: URLSearchParams;
}

const RouterContext = createContext<RouterContextType>({
  path: '/',
  navigate: () => {},
  queryParams: new URLSearchParams(),
});

function prototypeTransition(from: URL, to: URL) {
  if (from.pathname === '/') {
    if (to.pathname.startsWith('/product/')) return 'product';
    if (to.pathname.startsWith('/routine') || to.pathname === '/brands') return 'standard';
  }
  if (
    (from.pathname === '/blog' && to.pathname === '/blog' && !from.search && to.searchParams.has('category')) ||
    ((from.pathname === '/' || from.pathname.startsWith('/product/') || from.pathname === '/shop') &&
      (to.pathname === '/cart' || to.pathname === '/checkout')) ||
    (from.pathname === '/cart' && to.pathname === '/checkout') ||
    (from.pathname === '/checkout' && to.pathname.startsWith('/order-success/')) ||
    (from.pathname.startsWith('/order-success/') && to.pathname === '/profile') ||
    (from.pathname === '/login' && to.pathname === '/profile')
  ) return 'standard';
  return undefined;
}

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [path, setPath] = useState(() => typeof window === 'undefined' ? '/' : window.location.pathname);
  const [queryParams, setQueryParams] = useState(() => new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search));
  const transition = useRef<ViewTransition>();
  const navigation = useRef(0);

  useEffect(() => {
    const handlePopState = () => {
      navigation.current += 1;
      transition.current?.skipTransition();
      setPath(window.location.pathname || '/');
      setQueryParams(new URLSearchParams(window.location.search));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (newPath: string, options?: NavigationOptions) => {
    const from = new URL(window.location.href);
    const target = new URL(newPath, from);
    if (target.origin !== from.origin || target.href === from.href) return;

    const id = ++navigation.current;
    transition.current?.skipTransition();

    const update = () => {
      if (id !== navigation.current) return;
      window.history.pushState({}, '', target.pathname + target.search + target.hash);
      setPath(target.pathname);
      setQueryParams(new URLSearchParams(target.search));
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    const type = prototypeTransition(from, target);
    if (!type || !document.startViewTransition || prefersReducedMotion()) {
      update();
      return;
    }

    const root = document.documentElement;
    root.dataset.storefrontTransition = type;
    const fromImage = type === 'product' ? options?.image : undefined;
    if (fromImage) fromImage.style.viewTransitionName = 'product-hero';

    let nextTransition: ViewTransition;
    try {
      nextTransition = document.startViewTransition(() => {
        if (fromImage) fromImage.style.viewTransitionName = '';
        flushSync(update);
      });
    } catch {
      if (fromImage) fromImage.style.viewTransitionName = '';
      delete root.dataset.storefrontTransition;
      update();
      return;
    }

    transition.current = nextTransition;
    const clean = () => {
      if (fromImage) fromImage.style.viewTransitionName = '';
      if (transition.current === nextTransition) {
        transition.current = undefined;
        delete root.dataset.storefrontTransition;
      }
    };
    void nextTransition.finished.then(clean, clean);
  };

  return <RouterContext.Provider value={{ path, navigate, queryParams }}>{children}</RouterContext.Provider>;
};

export const useRouter = () => useContext(RouterContext);
