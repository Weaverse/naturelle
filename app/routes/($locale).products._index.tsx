import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data as response } from "react-router";
import invariant from "tiny-invariant";
import { seoPayload } from "~/.server/seo";
import { ALL_PRODUCTS_QUERY } from "~/graphql/queries";
import { CACHE_DEFAULT, routeHeaders } from "~/utils/cache";
import { PAGINATION_SIZE } from "~/utils/const";
import { getPaginationVariables } from "~/utils/pagination";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { getRouteSeoMeta, type SeoConfig } from "~/utils/seo-meta";
import { unwrapStorefront } from "~/utils/storefront";
import { WeaverseContent } from "~/weaverse";

export const headers = routeHeaders;
export const shouldRevalidate = skipRevalidationForCartActions;

export async function loader({
  request,
  context: { storefront, weaverse },
}: LoaderFunctionArgs) {
  const variables = getPaginationVariables(request, {
    pageBy: PAGINATION_SIZE,
  });

  const data = unwrapStorefront(
    await storefront.graphql(ALL_PRODUCTS_QUERY, {
      variables,
      cache: CACHE_DEFAULT,
    }),
  );

  invariant(data, "No data returned from Shopify API");

  const seo = seoPayload.collection({
    url: request.url,
    collection: {
      id: "all-products",
      title: "All Products",
      handle: "products",
      descriptionHtml: "All the store products",
      description: "All the store products",
      seo: {
        title: "All Products",
        description: "All the store products",
      },
      metafields: [],
      products: data.products,
      updatedAt: "",
    },
  });

  const weaverseData = await weaverse.loadPage({
    type: "ALL_PRODUCTS",
  });
  return response({
    products: data.products,
    seo,
    weaverseData,
  });
}

export const meta: MetaFunction<typeof loader> = ({ loaderData, matches }) => {
  return getRouteSeoMeta(matches, loaderData?.seo as SeoConfig, {
    titleWithStoreName: true,
  });
};
export default function AllProducts() {
  return <WeaverseContent />;
}
