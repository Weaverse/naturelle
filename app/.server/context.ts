import { WeaverseClient } from "@weaverse/hydrogen/react-router";
import { createCustomerAccount } from "~/.server/customer-account";
import { getResponseRequestContexts } from "~/.server/request-context";
import { AppSession } from "~/.server/session";
import { createRequestStorefront } from "~/.server/storefront";
import {
  getFallbackLocalization,
  loadStoreLocalization,
  shouldLoadStoreLocalization,
} from "~/utils/localization.server";
import { DEFAULT_LOCALE } from "~/utils/const";
import { localeCode } from "~/utils/locale";
import { components } from "~/weaverse/components";
import { getThemeSchema } from "~/weaverse/schema.server";

/**
 * Creates the per-request values exposed to React Router loaders and actions.
 * Hydrogen 2026.10 no longer creates this application context for us.
 */
export async function createAppContext(
  request: Request,
  env: Env,
  executionContext: ExecutionContext,
) {
  /**
   * Open a cache instance in the worker and a custom session instance.
   */
  if (!env?.SESSION_SECRET) {
    throw new Error("SESSION_SECRET environment variable is not set");
  }

  const waitUntil = executionContext.waitUntil.bind(executionContext);
  const [cache, session] = await Promise.all([
    caches.open("hydrogen"),
    AppSession.init(request, [env.SESSION_SECRET]),
  ]);

  // Resolve the store's live locale allowlist with a known-safe context first.
  // Passing an arbitrary URL segment such as /en-xx to Storefront API would
  // otherwise fail GraphQL validation before the app can return a market 404.
  const bootstrapStorefront = createRequestStorefront({
    request,
    env,
    cache,
    waitUntil,
    locale: DEFAULT_LOCALE,
  });

  const localization = shouldLoadStoreLocalization(request)
    ? await loadStoreLocalization(bootstrapStorefront, request)
    : getFallbackLocalization(request);

  const storefront =
    localeCode(localization.selectedLocale) === localeCode(DEFAULT_LOCALE)
      ? bootstrapStorefront
      : createRequestStorefront({
          request,
          env,
          cache,
          waitUntil,
          locale: localization.selectedLocale,
        });

  // A non-default market needs a second fixed-locale request context. Retain
  // both contexts so response state captured by the bootstrap Markets query is
  // not dropped when the selected-market storefront handles the route.
  const responseRequestContexts = getResponseRequestContexts(
    bootstrapStorefront,
    storefront,
  );

  const customerAccount = createCustomerAccount({
    env,
    request,
    session,
    storefront,
    localization,
  });

  const weaverse = new WeaverseClient({
    storefront,
    locale: localization.selectedLocale,
    env,
    request,
    cache,
    waitUntil,
    themeSchema: getThemeSchema(localization),
    components,
    customerAccount,
  });

  return {
    env,
    cache,
    waitUntil,
    session,
    storefront,
    responseRequestContexts,
    customerAccount,
    weaverse,
    localization,
  };
}

export type AppContext = Awaited<ReturnType<typeof createAppContext>>;
