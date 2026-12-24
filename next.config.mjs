// Report-only for now: browsers log what the policy would block but block
// nothing. Once the console is clean on all 4 sites, rename the header to
// Content-Security-Policy and drop 'unsafe-inline' from script-src.
// Vercel already sends Strict-Transport-Security, so it isn't set here.
const contentSecurityPolicy = [
  "default-src 'self'",
  [
    "script-src 'self' 'unsafe-inline'",
    process.env.NODE_ENV === "development" ? "'unsafe-eval'" : "",
    "https://www.googletagmanager.com https://plausible.io https://portal.yakshaver.ai",
    "https://cxppusa1formui01cdnsa01-endpoint.azureedge.net https://*.mkt.dynamics.com",
  ]
    .filter(Boolean)
    .join(" "),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' https:",
  [
    "connect-src 'self' https://*.tinajs.io https://*.tina.io https://plausible.io",
    "https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
    "https://*.yakshaver.ai https://*.mkt.dynamics.com",
  ].join(" "),
  // 'self' because the Tina editor at /admin shows the site in an iframe
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://*.jotform.com https://*.tina.io https://*.tinajs.io",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://*.jotform.com https://*.mkt.dynamics.com",
  "frame-ancestors 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Only our own pages may frame the sites (the Tina editor does)
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    domains: ["assets.tina.io", "img.youtube.com"],
  },
  // The blog opengraph-image route reads banners/author photos from public/ via
  // fs at runtime; dynamic paths aren't statically traced, so without this the
  // files are missing from the serverless bundle and the image renders black
  outputFileTracingIncludes: {
    "/**/opengraph-image": [
      "./public/*/Blogs/**/*",
      "./public/*/Devs/**/*",
      "./public/default-images/**/*",
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      {
        source: "/blog/recording-work-item-snagit",
        destination: "/docs/recording-work-item-snagit",
        permanent: true,
      },
      {
        source: "/blog/recording-work-item-and-tips",
        destination: "/docs/recording-work-item-and-tips",
        permanent: true,
      },
      {
        source: "/docs/recording-work-item-smartphone",
        destination: "/docs/recording-on-mobile",
        permanent: true,
      },
      {
        source: "/docs/setting-up-other-recording-tools",
        destination: "/docs/third-party-tools-setup",
        permanent: true,
      },
      // An old copy of the YakShaver introduction that showed up as a duplicate
      // search result - the doc was retired, so send its readers to the live one
      {
        source: "/docs/how-to-use-yakshaver",
        destination: "/docs/introduction",
        permanent: true,
      },
      {
        source: "/zh/docs/how-to-use-yakshaver",
        destination: "/zh/docs/introduction",
        permanent: true,
      },
      // EagleEye retired its Power BI report - the portal has its own Email report
      {
        source: "/docs/step-4-integrate-power-bi-report",
        destination: "/docs/email-report",
        permanent: true,
      },
      {
        source: "/docs/update-power-bi-report",
        destination: "/docs/email-report",
        permanent: true,
      },
      {
        source: "/docs/report-description",
        destination: "/docs/email-report",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/admin",
        destination: "/admin/index.html",
      },
    ];
  },
};

export default nextConfig;
