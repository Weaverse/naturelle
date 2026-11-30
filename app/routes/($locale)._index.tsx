import { AnalyticsPageType } from "@shopify/hydrogen";
import type { PageType } from "@weaverse/hydrogen/react-router";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { seoPayload } from "~/.server/seo";
import type { Storefront } from "~/.server/storefront";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { getSeoMeta, type SeoConfig } from "~/utils/seo-meta";
import { validateWeaverseData, WeaverseContent } from "~/weaverse";

export const shouldRevalidate = skipRevalidationForCartActions;

export async function loader({ context, params }: LoaderFunctionArgs) {
  const storefront = context.storefront as Storefront;
  let { pathPrefix } = storefront.i18n;
  let locale = pathPrefix.slice(1);
  let type: PageType = "INDEX";

  if (params.locale && params.locale.toLowerCase() !== locale) {
    // Update for Weaverse: if it not locale, it probably is a custom page handle
    type = "CUSTOM";
  }
  let weaverseData = await context.weaverse.loadPage({ type });
  validateWeaverseData(weaverseData);
  let seo = seoPayload.home();

  return {
    weaverseData,
    analytics: {
      pageType: AnalyticsPageType.home,
    },
    seo,
  };
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  return getSeoMeta(data?.seo as SeoConfig);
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
