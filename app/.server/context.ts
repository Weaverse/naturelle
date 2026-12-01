import { WeaverseClient } from "@weaverse/hydrogen/react-router";
import { createCustomerAccount } from "~/.server/customer-account";
import { AppSession } from "~/.server/session";
import { createRequestStorefront } from "~/.server/storefront";
import {
  getFallbackLocalization,
  loadStoreLocalization,
  shouldLoadStoreLocalization,
} from "~/utils/localization.server";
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

  const storefront = createRequestStorefront({
    request,
    env,
    cache,
    waitUntil,
  });

  const localization = shouldLoadStoreLocalization(request)
    ? await loadStoreLocalization(storefront, request)
    : getFallbackLocalization(request);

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
    customerAccount,
    weaverse,
    localization,
  };
}

export type AppContext = Awaited<ReturnType<typeof createAppContext>>;
