import {
  type CacheInstance,
  type CachingStrategy,
  createShopifyRequestContext,
  createStorefrontClient,
  type PublicStorefrontClient,
  type RequestScopedPrivateStorefrontClient,
} from "@shopify/hydrogen";
import type { I18nLocale } from "~/types/type-locale";
import { getRequestI18n } from "~/utils/localization.server";

type StorefrontCallOptions = { cache?: CachingStrategy };

export type Storefront = (
  | RequestScopedPrivateStorefrontClient<StorefrontCallOptions>
  | PublicStorefrontClient<StorefrontCallOptions>
) & { locale: I18nLocale };

const BUYER_IP_HEADERS = [
  "oxygen-buyer-ip",
  "cf-connecting-ip",
  "x-forwarded-for",
] as const;

function getBuyerIp(headers: Headers): string | undefined {
  for (const header of BUYER_IP_HEADERS) {
    const buyerIp = headers.get(header)?.split(",")[0]?.trim();
    if (buyerIp) return buyerIp;
  }
  return process.env.NODE_ENV === "production" ? undefined : "127.0.0.1";
}

/** Creates Naturelle's request-scoped Hydrogen 2026.10 storefront client. */
export function createRequestStorefront({
  request,
  env,
  cache,
  waitUntil,
}: {
  request: Request;
  env: Env;
  cache: CacheInstance;
  waitUntil: ExecutionContext["waitUntil"];
}): Storefront {
  const locale = getRequestI18n(request);
  const buyerIp = getBuyerIp(request.headers);
  const config = {
    storeDomain: env.PUBLIC_STORE_DOMAIN,
    storefrontId: env.PUBLIC_STOREFRONT_ID || undefined,
    cache,
    waitUntil,
  };

  // Naturelle serves every market under a locale prefix, including the
  // default market. Hydrogen 2026.10's fixed-locale compatibility input is
  // the only request-context shape that preserves that URL contract.
  if (env.PRIVATE_STOREFRONT_API_TOKEN && buyerIp) {
    return createStorefrontClient({
      type: "private",
      requestContext: createShopifyRequestContext({
        request,
        i18n: locale,
        buyerIp,
      }),
      config: {
        ...config,
        privateStorefrontToken: env.PRIVATE_STOREFRONT_API_TOKEN,
      },
    }) as Storefront;
  }

  return createStorefrontClient({
    type: "public",
    requestContext: createShopifyRequestContext({ request, i18n: locale }),
    config: {
      ...config,
      publicStorefrontToken: env.PUBLIC_STOREFRONT_API_TOKEN || undefined,
    },
  }) as Storefront;
}
