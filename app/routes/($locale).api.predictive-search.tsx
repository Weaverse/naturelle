import { gql } from "@shopify/hydrogen";
import { data, type LoaderFunctionArgs } from "react-router";

import type {
  PredictiveArticleFragment,
  PredictiveCollectionFragment,
  PredictivePageFragment,
  PredictiveProductFragment,
  PredictiveQueryFragment,
  PredictiveSearchQuery,
  ProductCardFragment,
} from "storefront-api.generated";
import { PRODUCT_CARD_FRAGMENT } from "~/graphql/fragments";
import { NO_PREDICTIVE_SEARCH_RESULTS } from "~/hooks/use-predictive-search";
import { CACHE_SHORT } from "~/utils/cache";
import { ensureSupportedLocale } from "~/utils/locale";
import { unwrapStorefront } from "~/utils/storefront";
import {
  type NormalizedPredictiveSearch,
  type NormalizedPredictiveSearchResults,
  POPULAR_PRODUCTS_LIMIT,
} from "~/types/search-types";

type PredictiveSearchResultItem =
  | PredictiveArticleFragment
  | PredictiveCollectionFragment
  | PredictivePageFragment
  | PredictiveProductFragment;

type PredictiveSearchTypes =
  | "ARTICLE"
  | "COLLECTION"
  | "PAGE"
  | "PRODUCT"
  | "QUERY";

const DEFAULT_SEARCH_TYPES: PredictiveSearchTypes[] = [
  "ARTICLE",
  "COLLECTION",
  "PRODUCT",
  "QUERY",
];

/**
 * Fetches the search results from the predictive search API
 * requested by the SearchForm component
 */
export async function action({ request, params, context }: LoaderFunctionArgs) {
  ensureSupportedLocale(request, context);
  if (request.method !== "POST") {
    throw new Error("Invalid request method");
  }

  const search = await fetchPredictiveSearchResults({
    params,
    request,
    context,
  });

  return data(search);
}

async function fetchPredictiveSearchResults({
  params,
  request,
  context,
}: Pick<LoaderFunctionArgs, "params" | "context" | "request">) {
  const url = new URL(request.url);
  const searchParams = new URLSearchParams(url.search);
  let body: FormData | undefined;
  try {
    body = await request.formData();
  } catch {
    // ignore
  }
  const searchTerm = String(body?.get("q") || searchParams.get("q") || "")
    .trim()
    .slice(0, 100);
  const requestedLimit = Number(
    body?.get("limit") || searchParams.get("limit") || 10,
  );
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(10, Math.max(1, Math.trunc(requestedLimit)))
    : 10;
  const rawTypes = String(
    body?.get("type") || searchParams.get("type") || "ANY",
  );
  const searchTypes =
    rawTypes === "ANY"
      ? DEFAULT_SEARCH_TYPES
      : rawTypes
          .split(",")
          .map((t) => t.toUpperCase() as PredictiveSearchTypes)
          .filter((t) => DEFAULT_SEARCH_TYPES.includes(t));

  if (!searchTerm) {
    let popularProductsData: ProductCardFragment[] = [];
    try {
      const popularResponse = unwrapStorefront(
        await context.storefront.graphql(POPULAR_PRODUCTS_QUERY, {
          variables: { first: POPULAR_PRODUCTS_LIMIT },
          cache: CACHE_SHORT,
        }),
      ) as { products?: { nodes?: ProductCardFragment[] } };
      popularProductsData = popularResponse.products?.nodes || [];
    } catch {
      // Popular keywords remain usable if Shopify temporarily rejects this query.
    }
    const localePrefix = params.locale ? `/${params.locale}` : "";
    const popularProducts = popularProductsData.map((product) => ({
      __typename: "Product",
      handle: product.handle,
      id: product.id,
      image: product.images.nodes[0],
      title: product.title,
      vendor: product.vendor,
      url: `${localePrefix}/products/${product.handle}`,
      price: product.variants.nodes[0]?.price,
      compareAtPrice: product.variants.nodes[0]?.compareAtPrice,
      product: product as ProductCardFragment,
    }));

    return {
      searchResults: {
        results: [
          ...NO_PREDICTIVE_SEARCH_RESULTS.filter(
            (result) => result.type !== "products",
          ),
          { type: "products" as const, items: popularProducts },
        ],
        totalResults: popularProducts.length,
      },
      searchTerm,
      searchTypes,
    };
  }

  try {
    const searchResponse = unwrapStorefront(
      await context.storefront.graphql(PREDICTIVE_SEARCH_QUERY, {
        variables: {
          limit,
          limitScope: "EACH",
          searchTerm,
          types: searchTypes,
        },
        cache: CACHE_SHORT,
      }),
    );

    if (!searchResponse) {
      throw new Error("No data returned from Shopify API");
    }

    const searchResults = normalizePredictiveSearchResults(
      searchResponse.predictiveSearch,
      params.locale,
    );

    return { searchResults, searchTerm, searchTypes };
  } catch {
    return {
      searchResults: {
        results: NO_PREDICTIVE_SEARCH_RESULTS,
        totalResults: 0,
      },
      searchTerm,
      searchTypes,
      error: "Search is temporarily unavailable",
    };
  }
}

/**
 * Normalize results and apply tracking qurery parameters to each result url
 */
export function normalizePredictiveSearchResults(
  predictiveSearch: PredictiveSearchQuery["predictiveSearch"],
  locale: LoaderFunctionArgs["params"]["locale"],
): NormalizedPredictiveSearch {
  let totalResults = 0;
  if (!predictiveSearch) {
    return {
      results: NO_PREDICTIVE_SEARCH_RESULTS,
      totalResults,
    };
  }

  function applyTrackingParams(
    resource: PredictiveSearchResultItem | PredictiveQueryFragment,
    params?: string,
  ) {
    if (params) {
      return resource.trackingParameters
        ? `?${params}&${resource.trackingParameters}`
        : `?${params}`;
    } else {
      return resource.trackingParameters
        ? `?${resource.trackingParameters}`
        : "";
    }
  }

  const localePrefix = locale ? `/${locale}` : "";
  const results: NormalizedPredictiveSearchResults = [];

  if (predictiveSearch.queries.length) {
    results.push({
      type: "queries",
      items: predictiveSearch.queries.map((query: PredictiveQueryFragment) => {
        const trackingParams = applyTrackingParams(
          query,
          `q=${encodeURIComponent(query.text)}`,
        );

        totalResults += 1;
        return {
          __typename: query.__typename,
          handle: "",
          id: query.text,
          image: undefined,
          title: query.text,
          styledTitle: query.styledText,
          url: `${localePrefix}/search${trackingParams}`,
        };
      }),
    });
  }

  if (predictiveSearch.products.length) {
    results.push({
      type: "products",
      items: predictiveSearch.products.map(
        (product: PredictiveProductFragment) => {
          totalResults += 1;
          const trackingParams = applyTrackingParams(product);
          return {
            __typename: product.__typename,
            handle: product.handle,
            id: product.id,
            image: product.featuredImage,
            title: product.title,
            vendor: product.vendor,
            url: `${localePrefix}/products/${product.handle}${trackingParams}`,
            price: product.variants.nodes[0].price,
            compareAtPrice: product.variants.nodes[0].compareAtPrice,
            product: product as PredictiveProductFragment & ProductCardFragment,
          };
        },
      ),
    });
  }

  if (predictiveSearch.collections.length) {
    results.push({
      type: "collections",
      items: predictiveSearch.collections.map(
        (collection: PredictiveCollectionFragment) => {
          totalResults += 1;
          const trackingParams = applyTrackingParams(collection);
          return {
            __typename: collection.__typename,
            handle: collection.handle,
            id: collection.id,
            image: collection.image,
            title: collection.title,
            url: `${localePrefix}/collections/${collection.handle}${trackingParams}`,
          };
        },
      ),
    });
  }

  if (predictiveSearch.pages.length) {
    results.push({
      type: "pages",
      items: predictiveSearch.pages.map((page: PredictivePageFragment) => {
        totalResults += 1;
        const trackingParams = applyTrackingParams(page);
        return {
          __typename: page.__typename,
          handle: page.handle,
          id: page.id,
          image: undefined,
          title: page.title,
          url: `${localePrefix}/pages/${page.handle}${trackingParams}`,
        };
      }),
    });
  }

  if (predictiveSearch.articles.length) {
    results.push({
      type: "articles",
      items: predictiveSearch.articles.map(
        (article: PredictiveArticleFragment) => {
          totalResults += 1;
          const trackingParams = applyTrackingParams(article);
          return {
            __typename: article.__typename,
            handle: article.handle,
            id: article.id,
            image: article.image,
            title: article.title,
            url: `${localePrefix}/blogs/${article.blog.handle}/${article.handle}${trackingParams}`,
          };
        },
      ),
    });
  }

  return { results, totalResults };
}

const PREDICTIVE_SEARCH_QUERY = gql(
  `
  fragment PredictiveArticle on Article {
    __typename
    id
    title
    handle
    blog {
      handle
    }
    image {
      url
      altText
      width
      height
    }
    trackingParameters
  }
  fragment PredictiveCollection on Collection {
    __typename
    id
    title
    handle
    image {
      url
      altText
      width
      height
    }
    trackingParameters
  }
  fragment PredictivePage on Page {
    __typename
    id
    title
    handle
    trackingParameters
  }
  fragment PredictiveProduct on Product {
    __typename
    id
    title
    handle
    trackingParameters
    vendor
    ...ProductCard
    featuredImage {
      url
      altText
      width
      height
    }
  }
  fragment PredictiveQuery on SearchQuerySuggestion {
    __typename
    text
    styledText
    trackingParameters
  }
  query predictiveSearch(
    $country: CountryCode
    $language: LanguageCode
    $limit: Int!
    $limitScope: PredictiveSearchLimitScope!
    $searchTerm: String!
    $types: [PredictiveSearchType!]
  ) @inContext(country: $country, language: $language) {
    predictiveSearch(
      limit: $limit,
      limitScope: $limitScope,
      query: $searchTerm,
      types: $types,
    ) {
      articles {
        ...PredictiveArticle
      }
      collections {
        ...PredictiveCollection
      }
      pages {
        ...PredictivePage
      }
      products {
        ...PredictiveProduct
      }
      queries {
        ...PredictiveQuery
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

const POPULAR_PRODUCTS_QUERY = gql(
  `
  query PopularSearchProducts(
    $country: CountryCode
    $first: Int!
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    products(first: $first, sortKey: BEST_SELLING) {
      nodes {
        ...ProductCard
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);
