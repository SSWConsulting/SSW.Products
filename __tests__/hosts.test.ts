import { isPreviewHost, requestHost } from "@utils/hosts";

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
