import type { Locale } from "@utils/localeFromBreadcrumbs";

export interface ProductEntry { product: string; domain: string; }
export interface ResolveInput {
  hostname: string | null;
  pathname: string;
  productList: ProductEntry[];
  env: { defaultProduct: string };
  /** Raw `?product=` query and preview-product cookie values (local/staging). */
  previewProduct?: { query: string | null; cookie: string | null };
}
export interface ResolvedRoute { locale: Locale; product: string; internalPath: string; }

function isChineseDomain(hostname: string): boolean {
  return (
    hostname === "yakshaver.cn" ||
    hostname.endsWith(".yakshaver.cn") ||
    hostname === "yakshaver.com.cn" ||
    hostname.endsWith(".yakshaver.com.cn")
  );
}
function splitLocaleFromPath(pathname: string): { locale: Locale; rest: string } {
  if (pathname === "/zh" || pathname.startsWith("/zh/")) {
    return { locale: "zh", rest: pathname.slice(3) || "" };
  }
  return { locale: "en", rest: pathname };
}
function segments(path: string): string[] {
  return path.split("/").filter((s) => s.length > 0);
}

// The product's name as the product list spells it, or undefined when the
// value is not a known product. Case-insensitive, so "tiger" finds "Tiger".
function findProduct(
  value: string | null | undefined,
  productList: ProductEntry[]
): string | undefined {
  if (!value) {
    return undefined;
  }
  const wanted = value.toLowerCase();
  return productList.find(
    (p) => typeof p?.product === "string" && p.product.toLowerCase() === wanted
  )?.product;
}

// How the preview-product memory works on local/staging, mirroring the
// pre-[locale] middleware: ?product= wins, then the first path segment, then
// the cookie; `?product=` (empty) or `?product=default` forgets it.
const PREVIEW_PRODUCT_RESET = "default";

export interface PreviewProductMemory {
  /** The product to persist in the preview-product cookie, if any. */
  rememberProduct?: string;
  /** True when ?product= asked to forget the remembered product. */
  forgetProduct?: boolean;
}

// `internalPath` targets the app/[locale]/[product]/... route tree introduced
// in the same change set; middleware.ts rewrites to it. Public URLs are
// unchanged (rewrite, not redirect) — locale is invisible to clients.
export function resolveRequestRoute(
  input: ResolveInput
): (ResolvedRoute & PreviewProductMemory) | null {
  const { hostname, pathname, productList, env } = input;
  if (!hostname) return null;
  const isLocal = hostname.includes("localhost") || hostname.includes("127.0.0.1");
  const isStaging = hostname.includes("vercel.app");

  if (!isLocal && !isStaging && isChineseDomain(hostname)) {
    const { rest } = splitLocaleFromPath(pathname);
    return {
      locale: "zh",
      product: "YakShaver",
      internalPath: buildPath("zh", "YakShaver", rest, productList),
    };
  }
  const { locale, rest } = splitLocaleFromPath(pathname);
  const seg = segments(rest);

  if (isLocal || isStaging) {
    const pathProduct = findProduct(seg[0], productList);

    // ?product= (empty) or ?product=default forgets the remembered product.
    const queryValue = input.previewProduct?.query ?? null;
    const isReset =
      queryValue !== null &&
      (queryValue === "" || queryValue.toLowerCase() === PREVIEW_PRODUCT_RESET);
    const queryProduct = isReset ? undefined : findProduct(queryValue, productList);
    const cookieProduct = isReset
      ? undefined
      : findProduct(input.previewProduct?.cookie, productList);

    const product = pathProduct ?? queryProduct ?? cookieProduct ?? env.defaultProduct;

    // A URL that already targets the internal tree (e.g. an og:image Next
    // derives from the route path) must not be prefixed again.
    if (isInternalPath(seg, productList)) {
      const internalPath = `/${seg.join("/")}`;
      const productToRemember = queryProduct ?? pathProduct;
      if (isReset) {
        return { locale, product, internalPath, forgetProduct: true };
      }
      if (productToRemember && productToRemember !== cookieProduct) {
        return { locale, product, internalPath, rememberProduct: productToRemember };
      }
      return { locale, product, internalPath };
    }

    // A product segment in the path is rewritten to its canonical spelling,
    // like the pre-[locale] middleware did (/tiger/docs → /en/Tiger/docs).
    const internalPath = pathProduct
      ? `/${locale}/${pathProduct}${seg.length > 1 ? `/${seg.slice(1).join("/")}` : ""}`
      : `/${locale}/${product}${cleanRest(rest)}`;

    const productToRemember = queryProduct ?? pathProduct;
    if (isReset) {
      return { locale, product, internalPath, forgetProduct: true };
    }
    if (productToRemember && productToRemember !== cookieProduct) {
      return { locale, product, internalPath, rememberProduct: productToRemember };
    }
    return { locale, product, internalPath };
  }

  const product = productList.find((p) => p.domain === hostname)?.product ?? null;
  if (!product) return null;
  return { locale, product, internalPath: buildPath(locale, product, rest, productList) };
}

// rest is something like "/blog", "/" or "" - strip the trailing slash so the
// internal path doesn't end in "/en/YakShaver/".
function cleanRest(rest: string): string {
  return rest === "/" ? "" : rest.replace(/\/$/, "");
}

// True when the path already carries the /<locale>/<product> prefix the
// internal route tree uses - e.g. an og:image URL Next derives from the route.
// Serving it as-is instead of prefixing again keeps those URLs resolving.
function isInternalPath(seg: string[], productList: ProductEntry[]): boolean {
  return (
    (seg[0] === "en" || seg[0] === "zh") &&
    productList.some((p) => p.product === seg[1])
  );
}

function buildPath(locale: Locale, product: string, rest: string, productList: ProductEntry[]): string {
  const seg = segments(rest);
  if (isInternalPath(seg, productList)) {
    return `/${seg.join("/")}`;
  }
  if (productList.some((p) => p.product === seg[0])) {
    // rest already starts with the product name; just prefix locale
    const restPath = seg.length > 1 ? `/${seg.join("/")}` : `/${seg[0]}`;
    return `/${locale}${restPath}`;
  }
  return `/${locale}/${product}${cleanRest(rest)}`;
}
