import FooterServer from "@comps/shared/FooterServer";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import NavBarServer from "@comps/shared/NavBarServer";
import { getFaviconHref } from "@utils/favicon";
import { getGoogleTagId } from "@utils/getGoogleTagId";
import { getDomainForTenant } from "@utils/tenancy";
import "@app/globals.css";
import QueryProvider from "@comps/providers/QueryProvider";
import HostnameProvider from "@comps/providers/HostnameProvider";
import LocaleProvider from "@comps/providers/LocaleProvider";

const inter = Inter({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; product: string }>;
}): Promise<Metadata> {
  const { product } = await params;
  const domain = getDomainForTenant(product);

  return {
    metadataBase: domain ? new URL(`https://${domain}`) : undefined,
    title: {
      default: product,
      template: "%s",
    },
    openGraph: {
      siteName: product,
      type: "website",
      images: [`/default-images/${product}-og.png`],
    },
    twitter: {
      card: "summary_large_image",
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string; product: string }>;
}) {
  const { locale, product } = await params;
  const googleTagId = getGoogleTagId(product);
  const htmlLang = locale === "zh" ? "zh-CN" : "en";
  const skipLinkLabel = locale === "zh" ? "跳到主要内容" : "Skip to main content";
  // This layout must stay static (no headers()/getLocale()) so every tenant
  // page can be CDN-cached, so the hostname can't come from the request. The
  // product's canonical domain is a static stand-in: contextual links built
  // from it (/zh-prefixed in Chinese) resolve to the right page on every host,
  // including the .cn mirror, because middleware rewrites them. Only the
  // visible URL differs - on .cn, internal links keep their /zh prefix.
  const hostname = getDomainForTenant(product) ?? "";

  return (
    // data-scroll-behavior tells next's router to suppress the smooth scroll
    // from globals.css while it navigates, so only in-page hash links animate
    <html lang={htmlLang} data-scroll-behavior="smooth">
      <head>
        <link rel="icon" href={getFaviconHref(product)} />
        
        {product === "YakShaver" && (
          <>
            <Script
              data-domain="yakshaver.ai"
              src="https://plausible.io/js/script.hash.outbound-links.pageview-props.tagged-events.js"
            />
            <Script
              src="https://portal.yakshaver.ai/embed.js"
              data-yak-key="yak_pub_eb2d73fc33ab8a3db7bf62d077bb2f38"
            />
          </>
        )}
        {product === "EagleEye" && (
          <>
            <Script
              async
              src="https://plausible.io/js/pa-mLKH9kmb_Ab1FoQjBIRMA.js"
            />
            <Script id="plausible-init">
              {`
                window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};
                plausible.init()
              `}
            </Script>
            <Script
              src="https://portal.yakshaver.ai/embed.js"
              data-yak-key="yak_pub_eb2d73fc33ab8a3db7bf62d077bb2f38"
            />
          </>
        )}
      </head>
      <body
        className={`min-h-screen flex-col flex ${inter.className} relative bg-gray-light`}
        >
        <Script
          async
          src={`https://www.googletagmanager.com/gtag/js?id=${googleTagId}`}
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${googleTagId}');
          `}
        </Script>
        {/* The first Tab stop, for WCAG 2.4.1. It sits off screen until focused
            and jumps past the nav. tabIndex on main makes every browser move focus. */}
        <a
          href="#main-content"
          className="fixed left-4 top-4 z-50 -translate-y-[200%] rounded-md bg-white px-4 py-2 font-semibold text-ssw-charcoal focus:translate-y-0"
        >
          {skipLinkLabel}
        </a>
        <HostnameProvider hostname={hostname}>
          <LocaleProvider locale={locale}>
          <QueryProvider>
            {/* The clip wraps the nav too, so a block's glow can rise behind it */}
            <div className="overflow-clip grow">
              <NavBarServer product={product} locale={locale} hostname={hostname} />
              <main
                id="main-content"
                tabIndex={-1}
                className="scroll-mt-28 focus:outline-none"
              >
                {children}
              </main>
            </div>
          </QueryProvider>
          <FooterServer product={product} locale={locale} />
          </LocaleProvider>
        </HostnameProvider>
      </body>
    </html>
  );
}
