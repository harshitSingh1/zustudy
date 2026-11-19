import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { resolveRouteMeta } from '@/app/route-metadata';
import { useTranslation } from '@/hooks/useTranslation';

const CANONICAL_ORIGIN = 'https://zustudy.xyz';

const PRIVATE_ROUTE_PREFIXES = [
  '/app',
  '/admin',
  '/onboarding',
  '/login',
  '/signup',
  '/forgot-password',
  '/verify',
  '/reset-password',
  '/auth',
];

function isPrivateOrAuthRoute(pathname: string): boolean {
  return PRIVATE_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function upsertMetaTag(name: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Synchronizes document title, robots directives (`noindex, nofollow` on private/auth/admin routes),
 * and canonical URLs (`https://zustudy.xyz/...`) on route navigation.
 */
export function useDocumentHeadSeo(overrideTitle?: string) {
  const { pathname } = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const isPrivate = isPrivateOrAuthRoute(pathname);
    upsertMetaTag('robots', isPrivate ? 'noindex, nofollow' : 'index, follow');

    const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    if (!isPrivate) {
      upsertCanonicalLink(`${CANONICAL_ORIGIN}${normalizedPath}`);
    }

    if (overrideTitle) {
      document.title = `${overrideTitle} | ZUSTUDY`;
      return;
    }

    const meta = resolveRouteMeta(pathname);
    if (meta?.titleKey) {
      const label = t(meta.titleKey);
      document.title = label ? `${label} | ZUSTUDY` : 'ZUSTUDY - Your Personal Study Companion';
    } else if (pathname === '/privacy') {
      document.title = 'Privacy Policy | ZUSTUDY';
    } else if (pathname === '/terms') {
      document.title = 'Terms of Service | ZUSTUDY';
    } else if (pathname === '/help') {
      document.title = 'Help Centre | ZUSTUDY';
    } else {
      document.title = 'ZUSTUDY - Your Personal Study Companion';
    }
  }, [pathname, overrideTitle, t]);
}
