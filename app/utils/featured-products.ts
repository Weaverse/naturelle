import { gql } from "@shopify/hydrogen";
import type { LoaderFunctionArgs } from "react-router";
import type { FeaturedProductsQuery } from "storefront-api.generated";
import invariant from "tiny-invariant";
import { PRODUCT_CARD_FRAGMENT } from "~/graphql/fragments";
import { CACHE_DEFAULT } from "~/utils/cache";
import { maybeFilterOutCombinedListingsQuery } from "~/utils/combined-listings";
import { unwrapStorefront } from "~/utils/storefront";

export async function getFeaturedProducts(
  storefront: LoaderFunctionArgs["context"]["storefront"],
) {
  const featuredProductsData = unwrapStorefront<FeaturedProductsQuery>(
    await storefront.graphql(FEATURED_PRODUCTS_QUERY, {
      variables: {
        pageBy: 16,
        query: maybeFilterOutCombinedListingsQuery,
      },
      cache: CACHE_DEFAULT,
    }),
  );

  invariant(
    featuredProductsData,
    "No featured products data returned from Shopify API",
  );

  return featuredProductsData;
}

export type FeaturedProductsData = Awaited<
  ReturnType<typeof getFeaturedProducts>
>;

export const FEATURED_PRODUCTS_QUERY = gql(
  `
  query featuredProducts(
    $country: CountryCode
    $language: LanguageCode
    $pageBy: Int = 16
    $query: String
  ) @inContext(country: $country, language: $language) {
    featuredProducts: products(first: $pageBy, sortKey: BEST_SELLING, query: $query) {
      nodes {
        ...ProductCard
      }
    }
  }

`,
  [PRODUCT_CARD_FRAGMENT],
);
