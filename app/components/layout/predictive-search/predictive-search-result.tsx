import { useTranslation } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { Link } from "~/components/link";
import type {
  NormalizedPredictiveSearchResultItem,
  NormalizedPredictiveSearchResults,
  SearchResultTypeProps,
} from "~/types/search-types";
import { SearchResultItem } from "./result-item";

export function PredictiveSearchResult({
  goToSearchResult,
  items,
  searchTerm,
  type,
}: SearchResultTypeProps) {
  const { t } = useTranslation();
  const typeLabel = {
    articles: t("search.articles"),
    collections: t("search.collections"),
    pages: t("search.pages"),
    products: t("search.products"),
    queries: t("search.suggestions"),
  }[type];
  const categoryUrl = `/search?q=${
    searchTerm.current
  }&type=${pluralToSingularSearchType(type)}`;

  return (
    <div
      className="predictive-search-result flex flex-col gap-3 divide-y divide-border-subtle"
      key={type}
    >
      <Link prefetch="intent" to={categoryUrl} onClick={goToSearchResult}>
        <span className="uppercase font-semibold font-heading text-xl">
          {typeLabel}
        </span>
      </Link>
      <ul
        className={clsx(
          "pt-5",
          type === "products" ? "space-y-4" : "space-y-1",
        )}
      >
        {items.map((item: NormalizedPredictiveSearchResultItem) => (
          <SearchResultItem
            goToSearchResult={goToSearchResult}
            item={item}
            key={item.id}
          />
        ))}
      </ul>
    </div>
  );
}

/**
 * Converts a plural search type to a singular search type
 *
 * @example
 * ```js
 * pluralToSingularSearchType('articles'); // => 'ARTICLE'
 * pluralToSingularSearchType(['articles', 'products']); // => 'ARTICLE,PRODUCT'
 * ```
 */
function pluralToSingularSearchType(
  type:
    | NormalizedPredictiveSearchResults[number]["type"]
    | NormalizedPredictiveSearchResults[number]["type"][],
) {
  const plural = {
    articles: "ARTICLE",
    collections: "COLLECTION",
    pages: "PAGE",
    products: "PRODUCT",
    queries: "QUERY",
  };

  if (typeof type === "string") {
    return plural[type];
  }

  return type.map((t) => plural[t]).join(",");
}
