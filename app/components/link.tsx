import { useThemeSettings } from "@weaverse/hydrogen/react-router";
import {
  Link as RemixLink,
  type LinkProps as RemixLinkProps,
  NavLink as RemixNavLink,
  type NavLinkProps as RemixNavLinkProps,
} from "react-router";
import { useRootLoaderData } from "~/root";
import { DEFAULT_LOCALE } from "~/utils/const";
import { prefixPathWithLocale } from "~/utils/locale";

type LinkProps = Omit<RemixLinkProps, "className"> & {
  className?: RemixNavLinkProps["className"] | RemixLinkProps["className"];
};

/**
 * In our app, we've chosen to wrap Remix's `Link` component to add
 * helper functionality. If the `to` value is a string (not object syntax),
 * we prefix the locale to the path if there is one.
 *
 * You could implement the same behavior throughout your app using the
 * Remix-native nested routes. However, your route and component structure
 * changes the level of nesting required to get the locale into the route,
 * which may not be ideal for shared components or layouts.
 *
 * Likewise, your internationalization strategy may not require a locale
 * in the pathname and instead rely on a domain, cookie, or header.
 *
 * Ultimately, it is up to you to decide how to implement this behavior.
 */
export function Link(props: LinkProps) {
  const { to, className, ...resOfProps } = props;
  const rootData = useRootLoaderData();
  let { enableViewTransition } = useThemeSettings();
  const selectedLocale = rootData?.selectedLocale ?? DEFAULT_LOCALE;

  let toWithLocale = to;

  if (typeof toWithLocale === "string") {
    toWithLocale = prefixPathWithLocale(toWithLocale, selectedLocale);
  }

  if (typeof className === "function") {
    return (
      <RemixNavLink
        viewTransition={enableViewTransition}
        to={toWithLocale}
        className={className}
        {...resOfProps}
      />
    );
  }

  return (
    <RemixLink
      viewTransition={enableViewTransition}
      to={toWithLocale}
      className={className}
      {...resOfProps}
    />
  );
}
