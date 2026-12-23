import { gql } from "@shopify/hydrogen";
import type { PageType } from "@weaverse/hydrogen/react-router";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { seoPayload } from "~/.server/seo";
import type { Storefront } from "~/.server/storefront";
import { CACHE_LONG } from "~/utils/cache";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { getRouteSeoMeta, type SeoConfig } from "~/utils/seo-meta";
import { unwrapStorefront } from "~/utils/storefront";
import { validateWeaverseData, WeaverseContent } from "~/weaverse";

export const shouldRevalidate = skipRevalidationForCartActions;

export async function loader({ context, params, request }: LoaderFunctionArgs) {
  const storefront = context.storefront as Storefront;
  let { pathPrefix } = storefront.i18n;
  let locale = pathPrefix.slice(1);
  let type: PageType = "INDEX";

  if (params.locale && params.locale.toLowerCase() !== locale) {
    // Update for Weaverse: if it not locale, it probably is a custom page handle
    type = "CUSTOM";
  }
  const [weaverseData, { shop }] = await Promise.all([
    context.weaverse.loadPage({ type }),
    storefront
      .graphql(HOME_SEO_QUERY, { cache: CACHE_LONG })
      .then(unwrapStorefront),
  ]);
  validateWeaverseData(weaverseData);
  const seo = seoPayload.home({ shop, url: request.url });

  return {
    weaverseData,
    seo,
  };
}

export const meta: MetaFunction<typeof loader> = ({ loaderData, matches }) => {
  return getRouteSeoMeta(matches, loaderData?.seo as SeoConfig);
};
export default function Homepage() {
  return (
    <div className="home">
      <WeaverseContent />
    </div>
  );
}

const RECOMMENDED_PRODUCTS_QUERY = `#graphql
  fragment RecommendedProduct on Product {
    id
    title
    handle
    priceRange {
      minVariantPrice {
        amount
        currencyCode
      }
    }
    images(first: 1) {
      nodes {
        id
        url
        altText
        width
        height
      }
    }
  }
  query RecommendedProducts ($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    products(first: 4, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...RecommendedProduct
      }
    }
  }
` as const;

const HOME_SEO_QUERY = gql(`
  query HomeSeo($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    shop {
      name
      description
    }
  }
`);
