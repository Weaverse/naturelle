import { defineShopifyRouteTemplates } from "@shopify/hydrogen";

/** Shopify resources map to Naturelle's market-prefixed route tree. */
export const routeTemplates = defineShopifyRouteTemplates({
  productInCollection: "/products/:productHandle",
});
