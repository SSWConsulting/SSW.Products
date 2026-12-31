// YakShaver's Chinese domains. They serve Chinese content on unprefixed paths
// and sit behind a proxy that passes the visitor's host in x-original-host.
export const CHINESE_HOSTS: ReadonlySet<string> = new Set([
  "yakshaver.cn",
  "www.yakshaver.cn",
  "yakshaver.com.cn",
  "www.yakshaver.com.cn",
]);

export const isChineseHost = (host: string): boolean => CHINESE_HOSTS.has(host);

// Each Chinese domain is registered under its own ICP filing number, so the
// host decides before the locale. Chinese pages elsewhere show yakshaver.cn's.
export function icpFilingFor(host: string, locale?: string): string | null {
  if (host === "yakshaver.com.cn" || host === "www.yakshaver.com.cn") {
    return "浙ICP备20009588号-7";
  }
  return isChineseHost(host) || locale === "zh" ? "浙ICP备20009588号-6" : null;
}

// Local dev and Vercel previews serve every product from one host, so the
// product comes from the path, ?product= or a cookie instead.
export function isPreviewHost(host: string): boolean {
  const name = host.replace(/:\d+$/, "");
  return name === "localhost" || name === "127.0.0.1" || name.endsWith(".vercel.app");
}

// Anyone can send x-original-host, so believe it only when it names a Chinese
// domain - the only thing our proxy sets it to. Otherwise a request to
// yakshaver.ai could claim to be localhost and switch on preview routing.
export function requestHost(headers: Headers): string | null {
  const original = headers.get("x-original-host");
  return original && isChineseHost(original) ? original : headers.get("host");
}
