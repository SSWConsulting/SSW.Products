// YakShaver's Chinese domains. They serve Chinese content on unprefixed paths
// and sit behind a proxy that passes the visitor's host in x-original-host.
export const CHINESE_HOSTS: ReadonlySet<string> = new Set([
  "yakshaver.cn",
  "www.yakshaver.cn",
  "yakshaver.com.cn",
  "www.yakshaver.com.cn",
]);

export const isChineseHost = (host: string): boolean => CHINESE_HOSTS.has(host);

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
