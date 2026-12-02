import { resolveRequestRoute } from "@utils/resolveRequestRoute";

const productList = [
  { product: "YakShaver", domain: "yakshaver.ai" },
  { product: "SSW", domain: "ssw.com.au" },
];
const env = { defaultProduct: "YakShaver" };

describe("resolveRequestRoute", () => {
  it("production en domain → /en/<product>/path", () => {
    expect(
      resolveRequestRoute({ hostname: "ssw.com.au", pathname: "/about", productList, env })
    ).toEqual({ locale: "en", product: "SSW", internalPath: "/en/SSW/about" });
  });
  it("production Chinese domain → /zh/YakShaver/path", () => {
    expect(
      resolveRequestRoute({ hostname: "yakshaver.cn", pathname: "/features", productList, env })
    ).toEqual({ locale: "zh", product: "YakShaver", internalPath: "/zh/YakShaver/features" });
  });
  it("production www Chinese domain → zh", () => {
    const zhResult = resolveRequestRoute({ hostname: "www.yakshaver.com.cn", pathname: "/", productList, env });
    expect(zhResult).not.toBeNull();
    expect(zhResult?.locale).toBe("zh");
  });
  it("root path on en domain → /en/<product>", () => {
    expect(
      resolveRequestRoute({ hostname: "yakshaver.ai", pathname: "/", productList, env })
    ).toEqual({ locale: "en", product: "YakShaver", internalPath: "/en/YakShaver" });
  });
  it("local default product, en", () => {
    expect(
      resolveRequestRoute({ hostname: "localhost:3000", pathname: "/blog", productList, env })
    ).toEqual({ locale: "en", product: "YakShaver", internalPath: "/en/YakShaver/blog" });
  });
  it("local /zh prefix → zh, prefix stripped", () => {
    expect(
      resolveRequestRoute({ hostname: "localhost:3000", pathname: "/zh/blog", productList, env })
    ).toEqual({ locale: "zh", product: "YakShaver", internalPath: "/zh/YakShaver/blog" });
  });
  it("local path starting with a product is not double-prefixed", () => {
    expect(
      resolveRequestRoute({ hostname: "localhost:3000", pathname: "/SSW/about", productList, env })
    ).toEqual({
      locale: "en",
      product: "SSW",
      internalPath: "/en/SSW/about",
      // the path product is remembered on local/staging, like the old middleware
      rememberProduct: "SSW",
    });
  });
  it("staging (vercel.app) behaves like local", () => {
    const stagingResult = resolveRequestRoute({ hostname: "ssw-products.vercel.app", pathname: "/", productList, env });
    expect(stagingResult).not.toBeNull();
    expect(stagingResult?.product).toBe("YakShaver");
  });
  it("unknown production host → null", () => {
    expect(
      resolveRequestRoute({ hostname: "unknown.example.com", pathname: "/", productList, env })
    ).toBeNull();
  });
});

describe("resolveRequestRoute preview-product memory (local/staging)", () => {
  it("remembers ?product= on the next response", () => {
    const resolved = resolveRequestRoute({
      hostname: "localhost:3000",
      pathname: "/docs",
      productList,
      env,
      previewProduct: { query: "SSW", cookie: null },
    });
    expect(resolved).toMatchObject({ locale: "en", product: "SSW", rememberProduct: "SSW" });
    expect(resolved?.internalPath).toBe("/en/SSW/docs");
  });

  it("falls back to the remembered cookie product", () => {
    const resolved = resolveRequestRoute({
      hostname: "ssw-products.vercel.app",
      pathname: "/docs",
      productList,
      env,
      previewProduct: { query: null, cookie: "SSW" },
    });
    expect(resolved).toMatchObject({ locale: "en", product: "SSW" });
    expect(resolved?.rememberProduct).toBeUndefined();
  });

  it("?product=default forgets the cookie and uses the default product", () => {
    const resolved = resolveRequestRoute({
      hostname: "localhost:3000",
      pathname: "/docs",
      productList,
      env,
      previewProduct: { query: "default", cookie: "SSW" },
    });
    expect(resolved).toMatchObject({ locale: "en", product: "YakShaver", forgetProduct: true });
  });

  it("a product in the path wins over query and cookie", () => {
    const resolved = resolveRequestRoute({
      hostname: "localhost:3000",
      pathname: "/SSW/docs",
      productList,
      env,
      previewProduct: { query: "YakShaver", cookie: "Tiger" },
    });
    expect(resolved).toMatchObject({ locale: "en", product: "SSW" });
    expect(resolved?.internalPath).toBe("/en/SSW/docs");
    // the path product routes the request, but ?product= is what gets remembered
    expect(resolved?.rememberProduct).toBe("YakShaver");
  });

  it("production requests never carry preview-product memory", () => {
    const resolved = resolveRequestRoute({
      hostname: "yakshaver.ai",
      pathname: "/docs",
      productList,
      env,
      previewProduct: { query: "SSW", cookie: "SSW" },
    });
    expect(resolved).toMatchObject({ locale: "en", product: "YakShaver" });
    expect(resolved?.rememberProduct).toBeUndefined();
    expect(resolved?.forgetProduct).toBeUndefined();
  });
});

describe("resolveRequestRoute internal-path pass-through", () => {
  it("serves an already-internal og:image URL on a production host", () => {
    expect(
      resolveRequestRoute({
        hostname: "yakshaver.ai",
        pathname: "/en/YakShaver/blog/new-support-macos/opengraph-image",
        productList,
        env,
      })
    ).toMatchObject({
      locale: "en",
      product: "YakShaver",
      internalPath: "/en/YakShaver/blog/new-support-macos/opengraph-image",
    });
  });

  it("serves an already-internal zh URL on the .cn domain", () => {
    expect(
      resolveRequestRoute({
        hostname: "yakshaver.cn",
        pathname: "/zh/YakShaver/blog/some-post/opengraph-image",
        productList,
        env,
      })
    ).toMatchObject({
      locale: "zh",
      product: "YakShaver",
      internalPath: "/zh/YakShaver/blog/some-post/opengraph-image",
    });
  });

  it("does not double-prefix an internal path on a preview host", () => {
    expect(
      resolveRequestRoute({
        hostname: "ssw-products-git-x.vercel.app",
        pathname: "/en/YakShaver/blog/x/opengraph-image",
        productList,
        env,
      })
    ).toMatchObject({
      internalPath: "/en/YakShaver/blog/x/opengraph-image",
    });
  });

  it("does not treat /en/<non-product> as internal", () => {
    expect(
      resolveRequestRoute({ hostname: "yakshaver.ai", pathname: "/en/about", productList, env })
    ).toMatchObject({ internalPath: "/en/YakShaver/en/about" });
  });
});
