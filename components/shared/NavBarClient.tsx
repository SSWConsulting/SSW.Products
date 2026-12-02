"use client";

import Image from "next/image";
import Link from "next/link";
import { useContextualLink, usePublicPathname } from "@utils/contextualLink";

import {
  NavigationBarLeftNavItemStringItem as NavItem,
  NavigationBarButtons,
} from "../../tina/__generated__/types";

import { cn } from "@/lib/utils";
import { NavGroup } from "@/types/nav-group";
import {
  MobileAnchor,
  MobileMenuContent,
  MobileMenuItem,
  MobileMenuRoot,
  MobileMenuTrigger,
  useMenuContext,
} from "@comps/NavBar/MobileMenu";
import {
  NavigationMenuBadge,
  NavigationMenuItem,
  NavigationMenuRoot,
} from "@comps/NavBar/NavigationMenu";
import { SubGroupContent, SubGroupTrigger } from "@comps/NavBar/SubGroup";
import { Button } from "@comps/ui/button";
import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import ExternalLinkIcon from "@comps/NavBar/ExternalLinkIcon";
import { BookingButton } from "./Blocks/BookingButton";
import LanguageToggle from "./LanguageToggle";
import GrowingLink from "@comps/GrowingLink";
import { ButtonVariant } from "./Blocks/buttonEnum";

interface NavBarClientProps {
  buttons: NavigationBarButtons[];
  items: (NavItem | NavGroup)[];
  currentLocale: string;
  /** Resolved server-side so /zh links render identically during SSR and after hydration. */
  hostname?: string;
  showLanguageToggle: boolean;

  bannerImage?: {
    imgSrc: string;
    imgHeight: number;
    imgWidth: number;
    alt: string;
  };
}

export default function NavBarClient({
  buttons,
  items,
  currentLocale,
  hostname,
  bannerImage,
  showLanguageToggle,
}: NavBarClientProps) {
  const contextualHref = useContextualLink(hostname);
  return (
    <MobileMenuRoot>
      <NavBarClientContent
        buttons={buttons}
        items={items}
        currentLocale={currentLocale}
        hostname={hostname}
        bannerImage={bannerImage}
        showLanguageToggle={showLanguageToggle}
        contextualHref={contextualHref}
      />
    </MobileMenuRoot>
  );
}

function NavBarClientContent({
  buttons,
  items,
  currentLocale,
  bannerImage,
  showLanguageToggle,
  contextualHref,
}: NavBarClientProps & { contextualHref: (href: string) => string }) {
  const { isOpen } = useMenuContext();
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  // The public path, so the comparison below matches both during prerender
  // (where usePathname returns the internal /<locale>/<product>/... path)
  // and in the browser (where it returns the visible URL).
  const pathname = usePublicPathname();

  // The .cn domains serve Chinese pages on bare paths while contextual hrefs
  // carry the /zh prefix, so compare both sides with the prefix stripped.
  const stripZhPrefix = (p: string) =>
    p === "/zh" ? "/" : p.startsWith("/zh/") ? p.slice(3) : p;

  // Collect all group sub-item hrefs so regular items don't falsely activate
  const groupSubHrefs = items
    .filter((i) => i.__typename === "NavigationBarLeftNavItemGroupOfStringItems")
    .flatMap((i) => ("items" in i ? i.items.map((s) => contextualHref(s.href)) : []));

  const isLinkActive = (href: string, excludeGroupOverlap = false) => {
    if (href.startsWith("http") || href.startsWith("#")) return false;
    const resolved = stripZhPrefix(contextualHref(href));
    const current = stripZhPrefix(pathname);
    if (current === resolved) return true;
    if (current.startsWith(resolved + "/")) {
      return (
        !excludeGroupOverlap ||
        !groupSubHrefs.some((h) => {
          const stripped = stripZhPrefix(h);
          return stripped !== resolved && current.startsWith(stripped);
        })
      );
    }
    return false;
  };

  useEffect(() => {
    const updateHeight = () => {
      if (headerRef.current) {
        setHeaderHeight(headerRef.current.offsetHeight);
      }
    };

    updateHeight();
    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, []);

  return (
    <MobileAnchor asChild>
      <NavigationMenuRoot ref={headerRef} mobileOpened={isOpen}>
        {bannerImage && (
          <NavigationMenuBadge {...bannerImage} currentLocale={currentLocale} />
        )}
        {items.map((item, index) => {
          if (
            item.__typename === "NavigationBarLeftNavItemGroupOfStringItems"
          ) {
            const isGroupActive = item.items.some(
              (subItem) => isLinkActive(subItem.href)
            );
            return (
              <NavigationMenuItem
                className="my-auto hidden xl:block"
                key={index}
              >
                <SubGroupTrigger label={item.label} isActive={isGroupActive} />
                <SubGroupContent>
                  {item.items.map((subItem, subIndex) => {
                    const isSubActive = isLinkActive(subItem.href);
                    return (
                    <li key={subIndex}>
                      <GrowingLink
                        {...(subItem.openInNewTab ? { target: "_blank" } : {})}
                        href={contextualHref(subItem.href)}
                        className={cn("flex items-center gap-1 min-h-[36px] min-w-[36px] w-fit underline-offset-4 transition-colors relative whitespace-nowrap writing-mode-horizontal", isSubActive && "after:scale-x-100 after:origin-left after:bg-ssw-red")}
                      >
                        {subItem!.label}
                        <ExternalLinkIcon href={subItem!.href} />
                      </GrowingLink>
                    </li>
                    );
                  })}
                </SubGroupContent>
              </NavigationMenuItem>
            );
          } else if (item.__typename === "NavigationBarLeftNavItemStringItem") {
            const isActive = isLinkActive(item.href, true);
            return (
              <NavigationMenuItem
                className="my-auto hidden xl:block"
                key={index}
              >
                <GrowingLink
                  href={contextualHref(item.href)}
                  {...(item.openInNewTab ? { target: "_blank" } : {})}
                  className={cn("mx-3 text-base flex flex-row gap-1 items-center min-h-[42px] rounded uppercase whitespace-nowrap writing-mode-horizontal", isActive && "after:scale-x-100 after:origin-left after:bg-ssw-red")}
                >
                  {item.label}
                  <ExternalLinkIcon href={item.href} />
                </GrowingLink>
              </NavigationMenuItem>
            );
          }
          return null;
        })}
        {/* Desktop Buttons */}
        {buttons.map((button, index) => {
          return (
            <NavigationMenuItem
              className={`hidden md:flex items-center ${
                index === buttons.length - 1 ? "pl-5" : "pl-5 xl:pl-12"
              }`}
              key={index}
            >
              <ButtonMap item={button} contextualHref={contextualHref} />
            </NavigationMenuItem>
          );
        })}
        {showLanguageToggle && (
          <NavigationMenuItem className="hidden md:flex pl-5 items-center">
            <LanguageToggle currentLocale={currentLocale} />
          </NavigationMenuItem>
        )}
        <NavigationMenuItem className="flex xl:hidden justify-end pl-5">
          <MobileMenuTrigger />
          <MobileMenuContent headerHeight={headerHeight}>
            <>
              {items.map((item, index) => {
                if (
                  item.__typename ===
                  "NavigationBarLeftNavItemGroupOfStringItems"
                ) {
                  if (!item.items) return <></>;

                  return item.items.map((subItem, subIndex) => {
                    const isSubActive = isLinkActive(subItem.href);
                    return (
                      <MobileMenuItem
                        openInNewTab={Boolean(subItem.openInNewTab)}
                        key={subIndex}
                        href={contextualHref(subItem.href)}
                        label={subItem.label}
                        isActive={isSubActive}
                      />
                    );
                  });
                }

                if (item.__typename === "NavigationBarLeftNavItemStringItem") {
                  const isActive = isLinkActive(item.href, true);
                  return (
                    <MobileMenuItem
                      label={item.label}
                      openInNewTab={Boolean(item.openInNewTab)}
                      href={contextualHref(item.href)}
                      isActive={isActive}
                      key={index}
                    />
                  );
                }
              })}
              {showLanguageToggle && (
                <li className="flex items-center py-1 mb-0 mt-4">
                  <LanguageToggle currentLocale={currentLocale} />
                </li>
              )}
            </>
          </MobileMenuContent>
        </NavigationMenuItem>
        {buttons.map((button, index) => {
          return (
            <NavigationMenuItem
              className={clsx(
                "w-full block md:hidden",
                index === buttons.length - 1 && index % 2 === 0
                  ? "col-span-2"
                  : "col-span-2 min-[390px]:col-span-1"
              )}
              key={index}
            >
              <ButtonMap
                className="w-full"
                item={button}
                contextualHref={contextualHref}
              />
            </NavigationMenuItem>
          );
        })}
      </NavigationMenuRoot>
    </MobileAnchor>
  );
}

const ButtonMap = ({
  item,
  className,
  contextualHref,
}: {
  item: NavigationBarButtons;
  className?: string;
  contextualHref: (href: string) => string;
}) => {
  switch (item?.__typename) {
    case "NavigationBarButtonsBookingButton":
      if (!item.Title || !item.JotFormId) return null;
      return (
        <BookingButton
          className={className}
          title={item.Title}
          jotFormId={item.JotFormId}
        />
      );
    case "NavigationBarButtonsActions": {
      return (
        <Button
          asChild
          variant={(item.variant as ButtonVariant) ?? ButtonVariant.SolidWhite}
          size="medium"
          className={cn(
            "flex gap-1",
            item.iconPosition === "left" ? "flex-row-reverse" : "flex-row",
            className
          )}
          href={item.url || ""}
          key={item.label}
        >
          <Link href={contextualHref(item.url || "")}>
            {item.label}

            {item.icon && (
              <div className="relative size-6">
                <Image
                  fill
                  src={item.icon}
                  alt={item.label || "Icon"}
                  className="inset-0"
                />
              </div>
            )}
          </Link>
        </Button>
      );
    }
  }
};
