import { NextRequest, NextResponse } from "next/server";
import { resolveRequestRoute, type ProductEntry } from "@utils/resolveRequestRoute";
import { requestHost } from "@utils/hosts";

function createYakShaverDownloadRedirect(
  targetProduct: string | null | undefined,
  pathname: string,
  request: NextRequest
): NextResponse | null {
  if (targetProduct !== "YakShaver" || pathname !== "/download") {
    return null;
  }

  return NextResponse.redirect(new URL("/install", request.url), 308);
}

// There's no public/favicon.ico: each product's icon is in public/favicons/.
// Without this rewrite, /favicon.ico reaches the [product] page route as a page
// called "favicon.ico", and that returns a 500.
function createFaviconRewrite(
  targetProduct: string | null | undefined,
  pathname: string,
  request: NextRequest
): NextResponse | null {
  if (!targetProduct || pathname !== "/favicon.ico") {
    return null;
  }

  return NextResponse.rewrite(
    new URL(`/favicons/${targetProduct}.ico`, request.url)
  );
}

// Preview and local hosts serve every product from one URL. The product is
// picked from ?product=, then the first path segment, then this cookie, so a
// reviewer who opens /?product=Tiger stays on Tiger when they click /docs.
// resolveRequestRoute folds that precedence into its result and reports what
// should be remembered here.
export const PREVIEW_PRODUCT_COOKIE = "preview-product";
const ONE_DAY_IN_SECONDS = 60 * 60 * 24;

export function middleware(request: NextRequest) {
  const hostname = requestHost(request.headers);
  const { pathname } = request.nextUrl;

  // Bypass rewriting for these paths.
  if (pathname.startsWith("/.well-known") || pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const productList: ProductEntry[] = process.env.NEXT_PUBLIC_PRODUCT_LIST
    ? JSON.parse(process.env.NEXT_PUBLIC_PRODUCT_LIST)
    : [];

  const resolved = resolveRequestRoute({
    hostname,
    pathname,
    productList,
    previewProduct: {
      query: request.nextUrl.searchParams.get("product"),
      cookie: request.cookies.get(PREVIEW_PRODUCT_COOKIE)?.value ?? null,
    },
    // Fallback product when nothing else identifies one (preview hosts only).
    env: { defaultProduct: process.env.DEFAULT_PRODUCT || "YakShaver" },
  });

  if (!resolved) {
    return NextResponse.next();
  }

  const faviconRewrite = createFaviconRewrite(resolved.product, pathname, request);
  if (faviconRewrite) {
    return faviconRewrite;
  }

  const downloadRedirect = createYakShaverDownloadRedirect(resolved.product, pathname, request);
  const response =
    downloadRedirect ?? NextResponse.rewrite(new URL(resolved.internalPath, request.url));

  if (resolved.forgetProduct) {
    response.cookies.delete({ name: PREVIEW_PRODUCT_COOKIE, path: "/" });
  } else if (resolved.rememberProduct) {
    response.cookies.set(PREVIEW_PRODUCT_COOKIE, resolved.rememberProduct, {
      path: "/",
      sameSite: "lax",
      httpOnly: true,
      secure: request.nextUrl.protocol === "https:",
      maxAge: ONE_DAY_IN_SECONDS,
    });
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next|static|favicon.ico|.*\\..*).*)",
    "/sitemap.xml",
    "/favicon.ico",
  ],
};
