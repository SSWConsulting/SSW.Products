"use client";

import { createContext, useContext } from "react";

/**
 * Carries the page's locale, resolved from the [locale] route segment, down to
 * client components.
 *
 * Client-side locale detection can't rely on the hostname (static pages are
 * shared between the .com/.ai and .cn domains, and the layout must not read
 * headers()) or on the pathname (usePathname returns the internal
 * /<locale>/<product>/... path during prerender but the public path in the
 * browser). The route param is static, host-independent and always right, so
 * contextual links and locale-keyed chrome read it from here.
 */
const LocaleContext = createContext<"en" | "zh" | undefined>(undefined);

export const usePageLocale = () => useContext(LocaleContext);

export default function LocaleProvider({
  locale,
  children,
}: {
  locale: string;
  children: React.ReactNode;
}) {
  return (
    <LocaleContext.Provider value={locale === "zh" ? "zh" : "en"}>
      {children}
    </LocaleContext.Provider>
  );
}
