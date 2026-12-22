import { useTranslation } from "@weaverse/hydrogen/react-router";
import { Suspense } from "react";
import { Await } from "react-router";
import { useRootLoaderData } from "~/root";
import { cn } from "~/utils/cn";
import { DEFAULT_LOCALE } from "~/utils/const";
import { prefixPathWithLocale, routeLanguageCode } from "~/utils/locale";
import { IconLogin } from "../icon";
import { Link } from "../link";

export function AccountLink({
  className,
  compact = false,
  variant = "icon",
}: {
  className?: string;
  compact?: boolean;
  variant?: "icon" | "label";
}) {
  const { t } = useTranslation();
  const rootData = useRootLoaderData();
  const isLoggedIn = rootData?.isLoggedIn;
  const locale = rootData?.selectedLocale ?? DEFAULT_LOCALE;
  const accountPath = prefixPathWithLocale("/account", locale);
  const loginSearch = new URLSearchParams({
    return_to: accountPath,
    locale: routeLanguageCode(locale.language),
  });
  const loginPath = `/account/login?${loginSearch}`;
  const iconLinkClassName = cn(
    "flex shrink-0 items-center justify-center focus:ring-primary/5",
    compact ? "size-5" : "size-8",
    className,
  );
  const icon = (
    <IconLogin
      aria-hidden="true"
      className={compact ? "size-5" : "size-6"}
      strokeWidth={compact ? 2 : 1}
    />
  );
  const fallback =
    variant === "label" ? (
      t("account.signInRegister")
    ) : (
      <span className={iconLinkClassName}>{icon}</span>
    );

  return (
    <Suspense fallback={fallback}>
      <Await resolve={isLoggedIn} errorElement={fallback}>
        {(loggedIn) => {
          if (variant === "label") {
            return loggedIn ? (
              <Link prefetch="intent" to="/account" className={className}>
                {t("account.title")}
              </Link>
            ) : (
              <a href={loginPath} className={className}>
                {t("account.signInRegister")}
              </a>
            );
          }

          return loggedIn ? (
            <Link
              aria-label={t("account.title")}
              prefetch="intent"
              to="/account"
              className={iconLinkClassName}
            >
              {icon}
            </Link>
          ) : (
            <a
              aria-label={t("account.signIn")}
              href={loginPath}
              className={iconLinkClassName}
            >
              {icon}
            </a>
          );
        }}
      </Await>
    </Suspense>
  );
}
