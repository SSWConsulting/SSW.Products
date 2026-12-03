import { getContextualHref, getContextualLocale, toPublicPath } from "@utils/contextualLink";

const products = ["YakShaver", "Tiger", "TimePro"];

describe("toPublicPath", () => {
  it("strips the internal /<locale>/<product> prefix", () => {
    expect(toPublicPath("/en/YakShaver/blog", products)).toBe("/blog");
    expect(toPublicPath("/zh/YakShaver/docs/introduction", products)).toBe("/docs/introduction");
    expect(toPublicPath("/en/Tiger", products)).toBe("/");
  });

  it("leaves public paths alone", () => {
    expect(toPublicPath("/blog", products)).toBe("/blog");
    expect(toPublicPath("/", products)).toBe("/");
    expect(toPublicPath("/zh/blog", products)).toBe("/zh/blog");
    expect(toPublicPath("/Tiger/docs", products)).toBe("/Tiger/docs");
  });

  it("does not strip when the second segment is not a product", () => {
    expect(toPublicPath("/zh/blog", products)).toBe("/zh/blog");
    expect(toPublicPath("/en/not-a-product/blog", products)).toBe("/en/not-a-product/blog");
  });
});

describe("getContextualHref with an explicit locale", () => {
  it("prefixes hrefs with /zh on a Chinese page on a non-.cn host", () => {
    expect(getContextualHref("/docs", "/docs", "yakshaver.ai", "zh")).toBe("/zh/docs");
  });

  it("keeps hrefs bare on an English page", () => {
    expect(getContextualHref("/docs", "/docs", "yakshaver.ai", "en")).toBe("/docs");
  });

  it("keeps hrefs bare on a .cn host regardless of page locale", () => {
    expect(getContextualHref("/docs", "/docs", "yakshaver.cn", "zh")).toBe("/docs");
  });

  it("falls back to the path heuristic without a locale", () => {
    expect(getContextualHref("/docs", "/zh/docs", "yakshaver.ai", undefined)).toBe("/zh/docs");
    expect(getContextualHref("/docs", "/docs", "yakshaver.ai", undefined)).toBe("/docs");
  });
});

describe("getContextualLocale with an explicit locale", () => {
  it("uses the page locale, so bare .cn paths read Chinese", () => {
    expect(getContextualLocale("/docs", "yakshaver.ai", "zh")).toBe("zh");
  });

  it("reads English on an English page even on a .cn host name", () => {
    expect(getContextualLocale("/", "yakshaver.cn", "en")).toBe("en");
  });

  it("falls back to the host + path heuristic without a locale", () => {
    expect(getContextualLocale("/", "yakshaver.cn", undefined)).toBe("zh");
    expect(getContextualLocale("/zh", "yakshaver.ai", undefined)).toBe("zh");
    expect(getContextualLocale("/", "yakshaver.ai", undefined)).toBe("en");
  });
});
