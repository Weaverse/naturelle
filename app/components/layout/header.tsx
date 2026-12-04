import { useThemeSettings } from "@weaverse/hydrogen/react-router";
import { cva } from "class-variance-authority";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouteError } from "react-router";
import { Logo } from "~/components/layout/logo";
import { Link } from "~/components/link";
import { useLockBodyScroll } from "~/hooks/use-lock-body-scroll";
import { useShopMenu } from "~/hooks/use-menu-shop";
import { cn } from "~/utils/cn";
import { useIsHomePath } from "~/utils/locale";
import { AccountLink } from "../account/account-link";
import { CartDrawer, CartDrawerTrigger } from "../cart/cart-drawer";
import { HeaderCountrySelector } from "./country-selector/header-country-selector";
import { HeaderMenuDrawer } from "./menu/drawer-menu";
import { MegaMenu } from "./menu/mega-menu";
import { ScrollingAnnouncement } from "./scrolling-announcement";
import { SearchToggle } from "./search-toggle";

let variants = cva("", {
  variants: {
    width: {
      full: "h-full w-full",
      stretch: "h-full w-full",
      fixed: "mx-auto h-full w-full lg:max-w-[1440px]",
    },
    padding: {
      full: "",
      stretch: "px-5 md:px-6 lg:px-10",
      fixed: "mx-auto px-5 md:px-6 lg:px-10",
    },
  },
});

function subscribeToScroll(onStoreChange: () => void) {
  window.addEventListener("scroll", onStoreChange, { passive: true });
  return () => window.removeEventListener("scroll", onStoreChange);
}

function getScrolledSnapshot() {
  return window.scrollY >= 50;
}

function getServerScrolledSnapshot() {
  return false;
}

export function Header() {
  let { headerMenu } = useShopMenu();
  const settings = useThemeSettings();
  const {
    enableTrialShipping,
    announcementMessage1,
    announcementMessage2,
    announcementMessage3,
    announcementMessage4,
    announcementMessage5,
    announcementMessage6,
    storeLocatorText,
    storeLocatorLink,
    headerHelpFaqText,
    headerHelpFaqLink,
    stickyAnnouncementBar,
    announcementBarHeight,
    headerWidth,
    enableTransparentHeader,
  } = settings;
  const isHome = useIsHomePath();
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    getScrolledSnapshot,
    getServerScrolledSnapshot,
  );
  const [isUtilitySearchOpen, setIsUtilitySearchOpen] = useState(false);
  let routeError = useRouteError();

  useLockBodyScroll(isUtilitySearchOpen);

  let enableTransparent = enableTransparentHeader && isHome && !routeError;
  let isTransparent = enableTransparent && !scrolled;
  let showTransparentHeader = isTransparent && !isUtilitySearchOpen;
  const hasAnnouncement =
    enableTrialShipping &&
    [
      announcementMessage1,
      announcementMessage2,
      announcementMessage3,
      announcementMessage4,
      announcementMessage5,
      announcementMessage6,
    ].some((message) => message?.trim());
  const resolvedAnnouncementBarHeight = announcementBarHeight || 48;
  const stickyAnnouncementBarHeight =
    hasAnnouncement && stickyAnnouncementBar
      ? resolvedAnnouncementBarHeight
      : 0;

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--announcement-bar-height",
      `${stickyAnnouncementBarHeight}px`,
    );

    return () => {
      document.documentElement.style.removeProperty(
        "--announcement-bar-height",
      );
    };
  }, [stickyAnnouncementBarHeight]);

  return (
    <>
      {hasAnnouncement && <ScrollingAnnouncement />}
      <header
        style={{ top: `${stickyAnnouncementBarHeight}px` }}
        className={cn(
          "z-40 w-full border-b [--header-utility-height:82px] transition-[background-color,border-color,color,box-shadow] duration-500 ease-in-out motion-reduce:transition-none",
          "border-border-subtle bg-header-bg text-(--color-header-text)",
          "hover:bg-header-bg",
          "hover:text-(--color-header-text)",
          enableTransparent
            ? "sticky w-full group/header mb-[calc(-1px-var(--height-nav))] desktop:mb-[calc(-1px-var(--header-utility-height)-var(--height-nav))]"
            : "sticky",
          scrolled ? "shadow-header" : "shadow-none",
          showTransparentHeader
            ? [
                "border-transparent bg-transparent text-(--color-transparent-header)",
                "has-[[data-header-menu-content]]:bg-header-bg has-[[data-header-menu-content]]:text-(--color-header-text)",
                "[&_.main-logo]:opacity-0 [&:hover_.main-logo]:opacity-100",
                "[&_.transparent-logo]:opacity-100 [&:hover_.transparent-logo]:opacity-0",
                "[&:has([data-header-menu-content])_.main-logo]:opacity-100",
                "[&:has([data-header-menu-content])_.transparent-logo]:opacity-0",
              ]
            : ["[&_.main-logo]:opacity-100", "[&_.transparent-logo]:opacity-0"],
        )}
      >
        <div
          className={cn(
            "hidden h-[var(--header-utility-height)] w-full items-center justify-center px-6 py-4 transition-colors duration-500 ease-in-out motion-reduce:transition-none desktop:flex lg:px-10",
            showTransparentHeader
              ? "bg-transparent text-(--color-transparent-header) group-hover/header:bg-background-subtle-1 group-hover/header:text-(--color-header-text) group-has-[[data-header-menu-content]]/header:bg-background-subtle-1 group-has-[[data-header-menu-content]]/header:text-(--color-header-text)"
              : "bg-background-subtle-1 text-(--color-header-text)",
          )}
        >
          <div className="mx-auto flex w-full max-w-page items-center justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-5 text-[13px] font-medium leading-normal">
              {storeLocatorText && (
                <Link to={storeLocatorLink}>{storeLocatorText}</Link>
              )}
              {headerHelpFaqText && (
                <Link to={headerHelpFaqLink}>{headerHelpFaqText}</Link>
              )}
            </div>

            <Logo
              width={87}
              className="z-30 flex w-21.75! shrink-0 flex-col items-center justify-center gap-[0.305px]"
            />

            <div className="flex min-w-0 flex-1 items-center justify-end gap-4.5 text-[13px] font-semibold leading-normal">
              {!isUtilitySearchOpen && (
                <>
                  <HeaderCountrySelector />
                  <AccountLink variant="label" className="whitespace-nowrap" />
                </>
              )}
              <div
                className={cn(
                  "flex min-w-0 items-center justify-end",
                  isUtilitySearchOpen ? "flex-1 gap-4.5" : "gap-3",
                )}
              >
                <SearchToggle
                  inline
                  compact
                  onInlineOpenChange={setIsUtilitySearchOpen}
                />
                <CartDrawerTrigger compact />
              </div>
            </div>
          </div>
        </div>
        <div
          data-header-menu-row
          className={cn(
            "z-40 flex h-nav items-center justify-center gap-2.5 transition-colors duration-500 ease-in-out motion-reduce:transition-none",
            showTransparentHeader
              ? "bg-transparent"
              : "bg-header-bg desktop:bg-transparent",
            variants({ width: headerWidth, padding: headerWidth }),
          )}
        >
          <HeaderMenuDrawer
            menu={headerMenu}
            className="block desktop:hidden"
          />
          <div className="shrink-0">
            <Logo className="z-30 flex py-1 sm:py-2.5 justify-start desktop:hidden" />
          </div>
          <MegaMenu menu={headerMenu} />
          <div className="z-30 flex min-w-0 flex-1 items-center justify-end gap-2 desktop:hidden">
            <AccountLink />
            <CartDrawerTrigger />
          </div>
        </div>
      </header>
      <CartDrawer />
    </>
  );
}
