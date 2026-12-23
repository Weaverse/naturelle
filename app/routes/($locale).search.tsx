import type { SearchSortKeys } from "@shopify/hydrogen/storefront-api-types";
import {
  type LoaderFunctionArgs,
  type MetaFunction,
  redirect,
  useLoaderData,
} from "react-router";
import { seoPayload } from "~/.server/seo";
import SearchResults from "~/components/search-results";
import { SearchView } from "~/components/root/analytics-views";
import { SEARCH_QUERY } from "~/graphql/queries";
import { CACHE_DEFAULT } from "~/utils/cache";
import { PAGINATION_SIZE } from "~/utils/const";
import { getPaginationVariables } from "~/utils/pagination";
import {
  clearFilterParams,
  clearPaginationParams,
  type SortParam,
} from "~/utils/filter";
import {
  getAppliedFilters,
  getFiltersFromSearchParams,
  getPriceRangeFilters,
} from "~/utils/product-filters";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { getRouteSeoMeta, type SeoConfig } from "~/utils/seo-meta";
import { unwrapStorefront } from "~/utils/storefront";

export const shouldRevalidate = skipRevalidationForCartActions;

export async function loader({ request, context }: LoaderFunctionArgs) {
  const { storefront } = context;
  const searchParams = new URL(request.url).searchParams;
  const searchTerm = searchParams.get("q")?.trim() ?? "";

  if (!searchTerm) {
    const cleanSearchParams = new URLSearchParams(searchParams);
    cleanSearchParams.delete("q");
    clearFilterParams(cleanSearchParams);
    clearPaginationParams(cleanSearchParams);

    if (cleanSearchParams.toString() !== searchParams.toString()) {
      const url = new URL(request.url);
      const pathname = url.pathname.replace(/\.data$/i, "");
      const query = cleanSearchParams.toString();
      throw redirect(`${pathname}${query ? `?${query}` : ""}`);
    }

    const seo = seoPayload.collection({
      url: request.url,
      collection: {
        id: "search",
        title: "Search",
        handle: "search",
        descriptionHtml: "Search products",
        description: "Search products",
        seo: {
          title: "Search",
          description: "Search products",
        },
        metafields: [],
        products: { nodes: [] },
        updatedAt: new Date().toISOString(),
      },
    });

    return {
      productfilters: [],
      appliedFilters: [],
      seo,
      searchTerm,
      products: null,
      lowestPriceProduct: null,
      highestPriceProduct: null,
    };
  }
  const variables = getPaginationVariables(request, {
    pageBy: PAGINATION_SIZE,
  });
  const { sortKey, reverse } = getSearchSortValuesFromParam(
    searchParams.get("sort") as SortParam,
  );

  const filters = getFiltersFromSearchParams(searchParams);
  const priceRangeFilters = getPriceRangeFilters(filters);

  const productSearchData = unwrapStorefront(
    await storefront.graphql(SEARCH_QUERY, {
      variables: {
        searchTerm,
        productFilters: filters,
        priceRangeFilters,
        sortKey,
        reverse,
        ...variables,
      },
      cache: CACHE_DEFAULT,
    }),
  );

  const { search: productSearch } = productSearchData;
  const products = {
    ...productSearch,
    nodes: productSearch.nodes.filter(
      (
        node,
      ): node is Extract<
        (typeof productSearch.nodes)[number],
        { id: string }
      > => Boolean(node && "id" in node),
    ),
  };

  const locale = context.storefront.i18n;
  const allFilterValues = products.productFilters.flatMap(
    (filter: any) => filter.values,
  );
  const appliedFilters = getAppliedFilters({
    filters,
    availableFilterValues: allFilterValues,
    locale,
  });

  const seo = seoPayload.collection({
    url: request.url,
    collection: {
      id: "search",
      title: "Search",
      handle: "search",
      descriptionHtml: "Search results",
      description: "Search results",
      seo: {
        title: "Search",
        description: `Showing ${products.nodes.length} search results for "${searchTerm}"`,
      },
      metafields: [],
      products,
      updatedAt: new Date().toISOString(),
    },
  });

  return {
    productfilters: products.productFilters,
    appliedFilters,
    seo,
    searchTerm,
    products,
    lowestPriceProduct: {
      ...productSearchData.lowestPriceProduct,
      nodes: productSearchData.lowestPriceProduct.nodes.filter(
        (node): node is Extract<typeof node, { priceRange: unknown }> =>
          Boolean(node && "priceRange" in node),
      ),
    },
    highestPriceProduct: {
      ...productSearchData.highestPriceProduct,
      nodes: productSearchData.highestPriceProduct.nodes.filter(
        (node): node is Extract<typeof node, { priceRange: unknown }> =>
          Boolean(node && "priceRange" in node),
      ),
    },
  };
}

export const meta: MetaFunction<typeof loader> = ({ loaderData, matches }) => {
  return getRouteSeoMeta(matches, loaderData?.seo as SeoConfig, {
    titleWithStoreName: true,
  });
};
export default function Search() {
  const { searchTerm, products } = useLoaderData<typeof loader>();
  return (
    <>
      <SearchView
        searchTerm={searchTerm}
        searchResults={{ totalCount: products?.totalCount ?? 0 }}
      />
      <SearchResults />
    </>
  );
}

function getSearchSortValuesFromParam(sortParam: SortParam | null): {
  sortKey: SearchSortKeys;
  reverse: boolean;
} {
  switch (sortParam) {
    case "price-high-low":
      return { sortKey: "PRICE", reverse: true };
    case "price-low-high":
      return { sortKey: "PRICE", reverse: false };
    default:
      return { sortKey: "RELEVANCE", reverse: false };
  }
}
