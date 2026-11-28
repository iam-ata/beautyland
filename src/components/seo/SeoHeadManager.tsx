import React, { useEffect } from 'react';
import { useRouter } from '@/context/RouterContext';
import { useStorefrontStore } from '@/stores/useStorefrontStore';
import { mountInjectedScripts } from '@/services/scriptInjector';
import { isEntityPublished } from '@/services/scheduler';
import { extractPlainText } from '@/utils/sanitizeRichHtml';

const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const upsertCanonical = (href: string) => {
  if (!href) return;
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
};

export const SeoHeadManager: React.FC = () => {
  const { path, queryParams, navigate } = useRouter();
  const { seo, cms, products, categories, blogPosts, customPages } = useStorefrontStore();

  // Execute active client-side redirect rules on storefront paths
  useEffect(() => {
    if (path.startsWith('/admin')) return;
    const matched = seo.redirects.find(
      (r) => r.active && r.from.trim() === path
    );
    if (matched && matched.to && matched.to !== path) {
      navigate(matched.to);
    }
  }, [path, seo.redirects, navigate]);

  useEffect(() => {
    const base = seo.baseDomain.replace(/\/+$/, '');
    const pageMeta = seo.pages.find((p) => p.path === path);

    let title = `${cms.siteName} | ${
      cms.siteSettings?.siteTagline || 'فروشگاه تخصصی لوازم آرایشی و عطر اصل'
    }`;
    let description = cms.siteSettings?.siteDescription || cms.footer.aboutText;
    let robots = path.startsWith('/admin') ? 'noindex,nofollow' : 'index,follow';
    let canonical = `${base}${path === '/' ? '' : path}`;
    let ogImage = `${base}${seo.defaultOgImage}`;
    let ogTitleOverride = '';
    let ogDescOverride = '';
    const schemas: Record<string, unknown>[] = [];

    if (seo.schemaEnabled.organization) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: seo.organizationName,
        url: base,
        logo: `${base}${cms.logoUrl}`,
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: cms.footer.phone.split('–')[0]?.trim() || '04131112244',
          contactType: 'customer service',
        },
      });
    }

    const activeCatSlug = path === '/shop' ? queryParams.get('category') : null;
    const activeCat = activeCatSlug
      ? categories.find((c) => c.slug === activeCatSlug && isEntityPublished(c))
      : undefined;

    if (activeCatSlug && !activeCat) {
      robots = 'noindex,nofollow';
    } else if (activeCat) {
      title = activeCat.metaTitle || `${activeCat.title} | ${seo.siteTitleSuffix}`;
      description =
        activeCat.metaDescription ||
        extractPlainText(activeCat.descriptionHtml || '') ||
        activeCat.shortDesc ||
        description;
      robots = activeCat.seoRobots || robots;
      canonical = activeCat.canonicalUrl || `${base}/shop?category=${activeCat.slug}`;
      if (activeCat.coverImage || activeCat.image) {
        ogImage = `${base}${activeCat.coverImage || activeCat.image}`;
      }
      ogTitleOverride = activeCat.ogTitle || '';
      ogDescOverride = activeCat.ogDescription || '';
    } else if (pageMeta) {
      title = pageMeta.title || title;
      description = pageMeta.description || description;
      robots = pageMeta.robots || robots;
      canonical = pageMeta.canonical || canonical;
      if (pageMeta.ogImage) ogImage = `${base}${pageMeta.ogImage}`;
      ogTitleOverride = pageMeta.ogTitle || '';
      ogDescOverride = pageMeta.ogDescription || '';
    } else if (path.startsWith('/product/')) {
      const slug = path.replace('/product/', '').split('?')[0];
      const product = products.find((p) => p.slug === slug && isEntityPublished(p));
      if (product) {
        title = product.metaTitle || `${product.title} | ${seo.siteTitleSuffix}`;
        description =
          product.metaDescription ||
          product.shortDescription ||
          extractPlainText(product.description);
        robots = product.seoRobots || 'index,follow';
        canonical = product.canonicalUrl || `${base}/product/${product.slug}`;
        ogImage = `${base}${product.thumbnail || product.images[0]}`;
        ogTitleOverride = product.ogTitle || '';
        ogDescOverride = product.ogDescription || '';

        if (seo.schemaEnabled.productOffer) {
          schemas.push({
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.title,
            image: `${base}${product.thumbnail}`,
            description,
            brand: { '@type': 'Brand', name: product.brandEn || product.brand },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'IRR',
              price: product.salePrice * 10,
              availability:
                product.stockCount > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
              url: canonical,
            },
          });
        }
      } else {
        robots = 'noindex,nofollow';
      }
    } else if (path.startsWith('/blog/')) {
      const slug = path.replace('/blog/', '').split('?')[0];
      const post = blogPosts.find((b) => b.slug === slug && isEntityPublished(b));
      if (post) {
        title = post.metaTitle || `${post.title} | ${seo.siteTitleSuffix}`;
        description = post.metaDescription || post.excerpt;
        robots = post.seoRobots || 'index,follow';
        canonical = post.canonicalUrl || `${base}/blog/${post.slug}`;
        ogImage = `${base}${post.image}`;
        ogTitleOverride = post.ogTitle || '';
        ogDescOverride = post.ogDescription || '';

        if (seo.schemaEnabled.article) {
          schemas.push({
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: post.title,
            author: { '@type': 'Person', name: post.author },
            image: ogImage,
            publisher: { '@type': 'Organization', name: seo.organizationName },
          });
        }
      } else {
        robots = 'noindex,nofollow';
      }
    } else if (path.startsWith('/page/') || path.startsWith('/routine/')) {
      const isRoutineRoute = path.startsWith('/routine/');
      const slug = path
        .replace(/^\/(page|routine)\//, '')
        .split('?')[0]
        .split('/')[0];
      const cp = customPages.find((item) =>
        isRoutineRoute
          ? item.slug === slug && item.routeMode === 'routine'
          : item.slug === slug
      );
      if (cp && isEntityPublished(cp)) {
        const prefix = cp.routeMode === 'routine' ? '/routine/' : '/page/';
        title = cp.metaTitle || `${cp.title} | ${seo.siteTitleSuffix}`;
        description = cp.metaDescription || cp.subtitle || description;
        canonical = cp.canonicalUrl || `${base}${prefix}${cp.slug}`;
        robots = cp.seoRobots || 'index,follow';
      } else {
        robots = 'noindex,nofollow';
      }
    } else if (path.startsWith('/admin')) {
      title = `پنل مدیریت و عملیات | ${cms.siteName}`;
      description = 'داشبورد مدیریت ویترین، کاتالوگ، سفارش‌ها، حسابداری و سئو بیوتی لند';
    }

    if (seo.schemaEnabled.breadcrumb && !path.startsWith('/admin')) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'خانه', item: base },
          ...(path !== '/'
            ? [{ '@type': 'ListItem', position: 2, name: title, item: canonical }]
            : []),
        ],
      });
    }

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots);
    upsertMeta('property', 'og:title', ogTitleOverride || title);
    upsertMeta('property', 'og:description', ogDescOverride || description);
    upsertMeta('property', 'og:image', ogImage);
    upsertMeta('property', 'og:url', canonical);
    upsertCanonical(canonical);

    const faviconHref = cms.siteSettings?.faviconUrl || cms.logoUrl;
    if (faviconHref) {
      let iconEl = document.head.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
      if (!iconEl) {
        iconEl = document.createElement('link');
        iconEl.setAttribute('rel', 'icon');
        document.head.appendChild(iconEl);
      }
      iconEl.setAttribute('href', faviconHref);
    }

    let ldEl = document.getElementById('beautyland-schema-ld') as HTMLScriptElement | null;
    if (!ldEl) {
      ldEl = document.createElement('script');
      ldEl.id = 'beautyland-schema-ld';
      ldEl.type = 'application/ld+json';
      document.head.appendChild(ldEl);
    }
    ldEl.textContent = JSON.stringify(schemas);
  }, [path, queryParams, seo, cms, products, categories, blogPosts, customPages]);

  // Storefront-only Analytics, Pixels, Chat, Verification Meta & Custom CSS/HTML injector
  useEffect(() => {
    return mountInjectedScripts(seo.scripts, path);
  }, [seo.scripts, path]);

  return null;
};
