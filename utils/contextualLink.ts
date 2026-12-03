'use client';

import { usePathname } from 'next/navigation';
import { useHostname } from '@comps/providers/HostnameProvider';
import { usePageLocale } from '@comps/providers/LocaleProvider';

const isExternalOrAnchor = (href: string) => href.startsWith('http') || href.startsWith('#');
const isChineseDomain = (hostname: string) => hostname.endsWith('.cn');
const isChineseContext = (pathname: string) => pathname.startsWith('/zh/') || pathname === '/zh';
const LOCALE_SEGMENTS = ['en', 'zh'];

const productNames = (() => {
  try {
    return (JSON.parse(process.env.NEXT_PUBLIC_PRODUCT_LIST || '[]') as { product?: string }[])
      .map((p) => p?.product)
      .filter((name): name is string => typeof name === 'string');
  } catch {
    return [];
  }
})();

/**
 * Middleware rewrites public URLs to the internal /<locale>/<product>/... tree
 * without changing what the browser shows, so usePathname() returns the
 * internal path during prerender/SSR but the public path after hydration.
 * Strip the /<locale>/<product> prefix when present so both agree.
 */
export const toPublicPath = (pathname: string, products: string[]): string => {
  const seg = pathname.split('/').filter(Boolean);
  if (
    seg.length >= 2 &&
    LOCALE_SEGMENTS.includes(seg[0]) &&
    products.includes(seg[1])
  ) {
    return `/${seg.slice(2).join('/')}`;
  }
  return pathname;
};

/** The public path of the current page, consistent between server and client. */
export const usePublicPathname = (): string => toPublicPath(usePathname() ?? '', productNames);

export const getContextualHref = (
  href: string,
  publicPathname: string,
  hostname: string,
  locale?: 'en' | 'zh'
): string => {
  if (isExternalOrAnchor(href) || isChineseDomain(hostname)) return href;
  const isZh = locale === 'zh' || (locale === undefined && isChineseContext(publicPathname));
  if (isZh) return href.startsWith('/zh/') ? href : `/zh${href}`;
  return href;
};

/**
 * Builds locale-aware hrefs.
 *
 * The public pathname comes from usePublicPathname() so prerendered pages
 * (internal path) and hydrated clients (visible path) agree; the locale comes
 * from LocaleProvider (the [locale] route param) with the pathname heuristic as
 * a fallback when no provider is present.
 *
 * The hostname exists because the .cn domains take their locale from the host
 * and serve unprefixed paths. `hostnameOverride` takes precedence over the
 * context, for callers that already hold the hostname.
 */
export const useContextualLink = (hostnameOverride?: string) => {
  const pathname = usePublicPathname();
  const contextHostname = useHostname();
  const pageLocale = usePageLocale();
  const hostname =
    hostnameOverride ??
    contextHostname ??
    (typeof window === 'undefined' ? '' : window.location.hostname);

  return (href: string) => getContextualHref(href, pathname, hostname, pageLocale);
};

/**
 * The locale the current page is being served in.
 *
 * Prefers the route-param locale from LocaleProvider, which is right on every
 * host - including the .cn domains, whose bare URLs carry no /zh prefix and
 * whose hostname isn't observable in a statically rendered page. Without a
 * provider, falls back to the host + path heuristic.
 */
export const getContextualLocale = (
  publicPathname: string,
  hostname: string,
  locale?: 'en' | 'zh'
): 'en' | 'zh' =>
  locale ?? (isChineseDomain(hostname) || isChineseContext(publicPathname) ? 'zh' : 'en');

/** Client-side counterpart, sourcing locale, host and path the way useContextualLink does. */
export const useContextualLocale = (hostnameOverride?: string): 'en' | 'zh' => {
  const pathname = usePublicPathname();
  const contextHostname = useHostname();
  const pageLocale = usePageLocale();
  const hostname =
    hostnameOverride ??
    contextHostname ??
    (typeof window === 'undefined' ? '' : window.location.hostname);

  return getContextualLocale(pathname, hostname, pageLocale);
};
