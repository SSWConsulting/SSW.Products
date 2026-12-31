import { icpFilingFor, isPreviewHost, requestHost } from "@utils/hosts";

describe("isPreviewHost", () => {
  it.each([
    "localhost:3000",
    "127.0.0.1:3000",
    "ssw-products-git-some-branch-tinacms.vercel.app",
  ])("accepts %s", (host) => {
    expect(isPreviewHost(host)).toBe(true);
  });

  it.each([
    "yakshaver.ai",
    "localhost.example.com",
    "vercel.app.example.com",
    "examplevercel.app",
  ])("rejects %s", (host) => {
    expect(isPreviewHost(host)).toBe(false);
  });
});

describe("requestHost", () => {
  const host = (headers: Record<string, string>) => requestHost(new Headers(headers));

  it("uses x-original-host when it names a Chinese domain", () => {
    expect(host({ host: "yakshaver.ai", "x-original-host": "yakshaver.cn" })).toBe("yakshaver.cn");
  });

  it.each(["localhost", "evil.yakshaver.cn", "tiger.example.com"])(
    "ignores x-original-host %s",
    (original) => {
      expect(host({ host: "yakshaver.ai", "x-original-host": original })).toBe("yakshaver.ai");
    },
  );
});

describe("icpFilingFor", () => {
  it.each([
    ["yakshaver.cn", "zh", "浙ICP备20009588号-6"],
    ["www.yakshaver.cn", "zh", "浙ICP备20009588号-6"],
    ["yakshaver.com.cn", "zh", "浙ICP备20009588号-7"],
    ["www.yakshaver.com.cn", "zh", "浙ICP备20009588号-7"],
    ["yakshaver.com.cn", undefined, "浙ICP备20009588号-7"],
    ["yakshaver.ai", "zh", "浙ICP备20009588号-6"],
    ["yakshaver.ai", "en", null],
  ])("shows %s with locale %s the filing number %s", (host, locale, expected) => {
    expect(icpFilingFor(host, locale)).toBe(expected);
  });
});
