import { LocaleProvider, ShopifyScripts } from "@shopify/hydrogen/react";
import {
  IMAGES_PLACEHOLDERS,
  useTranslation,
  withWeaverse,
} from "@weaverse/hydrogen/react-router";
import { Fragment } from "react";
import {
  isRouteErrorResponse,
  Links,
  type LoaderFunctionArgs,
  Meta,
  type MetaArgs,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useMatches,
  useNavigate,
  useRouteError,
  useRouteLoaderData,
} from "react-router";
import { Button } from "~/components/button";
import { CartProvider } from "~/components/cart/cart-store";
import { Footer } from "~/components/layout/footer";
import { Header } from "~/components/layout/header";
import { CartAnalytics, PageView } from "~/components/root/analytics-views";
import { CustomAnalytics } from "~/components/root/analytics";
import { GlobalLoading } from "~/components/root/global-loading";
import { Preloader } from "~/components/root/preloader";
import { ShopifyImage as Image } from "~/components/shopify-image";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { routeTemplates } from "~/utils/route-templates";
import { getSeoMeta, type SeoConfig } from "~/utils/seo-meta";
import tailwind from "./styles/app.css?url";
import { GlobalStyle } from "./weaverse/style";
import "@fontsource-variable/montserrat";
import "@fontsource/belleza";
import "@fontsource/cormorant/600.css";
import "@fontsource/playfair-display";
import { DEFAULT_LOCALE } from "./utils/const";
import { intlLocale } from "./utils/locale";
import { loadCriticalData, loadDeferredData } from "./utils/root.server";
import { useNonce } from "./utils/csp";

export type RootLoader = typeof loader;
export type RootLoaderData = Awaited<ReturnType<typeof loader>>;

export const shouldRevalidate = skipRevalidationForCartActions;

export function links() {
  return [
    {
      rel: "preconnect",
      href: "https://cdn.shopify.com",
    },
    {
      rel: "preconnect",
      href: "https://shop.app",
    },
    { rel: "ucp", href: "/.well-known/ucp" },
    { rel: "icon", type: "image/svg+xml", href: "/favicon.ico" },
  ];
}

/**
 * Access the result of the root loader from a React component.
 */
export const useRootLoaderData = () => {
  const [root] = useMatches();
  return root?.loaderData as RootLoaderData;
};

export async function loader(args: LoaderFunctionArgs) {
  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // Await the critical data required to render initial state of the page
  const criticalData = await loadCriticalData(args);

  return {
    ...deferredData,
    ...criticalData,
  };
}

export const meta = ({ loaderData }: MetaArgs<typeof loader>) => {
  return getSeoMeta(loaderData?.seo as SeoConfig);
};

export const Layout = withWeaverse(function RootLayout({
  children,
}: {
  children?: React.ReactNode;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const nonce = useNonce();
  const { t } = useTranslation();
  const data = useRouteLoaderData<RootLoader>("root");
  const locale = data?.selectedLocale ?? DEFAULT_LOCALE;

  // Bypass Weaverse theme layout for Hydrogen dev tools
  if (
    location.pathname === "/subrequest-profiler" ||
    location.pathname === "/graphiql"
  ) {
    return children;
  }

  return (
    <html lang={intlLocale(locale)}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link rel="stylesheet" href={tailwind} />
        {data ? (
          <ShopifyScripts
            nonce={nonce}
            shop={data.shopifyScripts.shop}
            i18n={data.shopifyScripts.i18n}
            analytics={{ channel: data.shopifyScripts.channel }}
            shopifyAnalytics={data.shopifyScripts.shopifyAnalytics}
            consent={{ mode: data.consent.mode }}
            routes={routeTemplates}
            navigate={navigate}
          />
        ) : null}
        <Meta />
        <Links />
        <GlobalStyle />
      </head>
      <body
        style={{ opacity: 0 }}
        className="transition-opacity !opacity-100 duration-300"
      >
        {data ? (
          <LocaleProvider locale={locale}>
            <CartProvider>
              <CustomAnalytics />
              <PageView />
              <CartAnalytics />
              <a href="#mainContent" className="sr-only">
                {t("accessibility.skipToContent")}
              </a>
              <Fragment key={`${locale.language}-${locale.country}`}>
                <Header />
                <main id="mainContent" className="grow">
                  {children}
                </main>
                <Footer />
              </Fragment>
            </CartProvider>
          </LocaleProvider>
        ) : (
          children
        )}
        <GlobalLoading />
        <Preloader />
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
});

function App() {
  return <Outlet />;
}

export default App;

export function ErrorBoundary() {
  const { t } = useTranslation();
  const routeError = useRouteError();
  let errorMessage = "";
  let errorStatus = 0;

  if (isRouteErrorResponse(routeError)) {
    errorMessage =
      routeError.status === 404
        ? t("system.pageNotFoundDescription")
        : routeError.status === 500
          ? t("system.internalError")
          : routeError.status === 403
            ? t("system.forbidden")
            : t("system.unexpectedError");
    errorStatus = routeError.status;
  } else if (routeError instanceof Error) {
    errorMessage = routeError.message;
  }

  return (
    <div className="relative flex h-screen w-full items-center justify-center">
      <div className="absolute inset-0 h-full w-full">
        <Image
          src={IMAGES_PLACEHOLDERS.banner_1}
          loading="lazy"
          className="h-full object-cover"
          sizes="auto"
        />
      </div>
      <div className="z-10 flex flex-col items-center gap-4 px-6 py-12 text-center sm:px-10 sm:py-20">
        <h2 className="font-medium text-white">{errorStatus}</h2>
        {errorMessage && (
          <span className="font-body font-normal text-white">
            {errorMessage}
          </span>
        )}
        <Button variant={"primary"} to="/">
          <span className="font-heading text-xl">
            {t("system.backToHomepage")}
          </span>
        </Button>
      </div>
    </div>
  );
}
