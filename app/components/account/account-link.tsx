import { useTranslation } from "@weaverse/hydrogen/react-router";
import { Suspense } from "react";
import { Await } from "react-router";
import { useRootLoaderData } from "~/root";
import { DEFAULT_LOCALE } from "~/utils/const";
import { prefixPathWithLocale, routeLanguageCode } from "~/utils/locale";
import { IconAccount, IconLogin } from "../icon";
import { Link } from "../link";

export function AccountLink({
  className,
  variant = "icon",
}: {
  className?: string;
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
  const fallback =
    variant === "label" ? t("account.signInRegister") : t("account.signIn");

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
            <Link prefetch="intent" to="/account" className={className}>
              <IconAccount />
            </Link>
          ) : (
            <a href={loginPath} className={className}>
              <IconLogin className="h-6 w-6" />
            </a>
          );
        }}
      </Await>
    </Suspense>
  );
}
