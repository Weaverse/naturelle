import { Cache } from "@shopify/hydrogen";

/**
 * Classic Hydrogen cached Storefront queries by default. Hydrogen 2026.10
 * only caches calls that pass a strategy, so keep the old default explicitly.
 */
export const CACHE_DEFAULT = Cache({
  mode: "public",
  maxAge: 1,
  staleWhileRevalidate: 86_399,
});

export const CACHE_SHORT = Cache.short();
export const CACHE_LONG = Cache.long();
export const CACHE_NONE = Cache.none();
export const CACHE_CONTROL_LONG = "public, max-age=3600, s-maxage=86400";

export function routeHeaders({
  loaderHeaders,
  parentHeaders,
}: {
  loaderHeaders: Headers;
  parentHeaders?: Headers;
}) {
  const parent = parentHeaders?.get("Cache-Control");
  if (parent?.includes("no-store")) {
    return { "Cache-Control": parent };
  }
  return {
    "Cache-Control":
      loaderHeaders.get("Cache-Control") ??
      "public, max-age=1, stale-while-revalidate=86399",
  };
}
