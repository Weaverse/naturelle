import type { MetaFunction } from "react-router";
import { data, type LoaderFunctionArgs } from "react-router";
import { seoPayload } from "~/.server/seo";
import { COLLECTIONS_QUERY } from "~/graphql/queries";
import { CACHE_DEFAULT } from "~/utils/cache";
import { getPaginationVariables } from "~/utils/pagination";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { getRouteSeoMeta, type SeoConfig } from "~/utils/seo-meta";
import { unwrapStorefront } from "~/utils/storefront";
import { WeaverseContent } from "~/weaverse";

export const shouldRevalidate = skipRevalidationForCartActions;

export async function loader({ context, request }: LoaderFunctionArgs) {
  const paginationVariables = getPaginationVariables(request, {
    pageBy: 16,
  });

  const { collections } = unwrapStorefront(
    await context.storefront.graphql(COLLECTIONS_QUERY, {
      variables: paginationVariables,
      cache: CACHE_DEFAULT,
    }),
  );

  const seo = seoPayload.listCollections({
    collections,
    url: request.url,
  });
  const weaverseData = await context.weaverse.loadPage({
    type: "COLLECTION_LIST",
  });
  return data({
    collections,
    seo,
    weaverseData,
  });
}

export const meta: MetaFunction<typeof loader> = ({ loaderData, matches }) => {
  return getRouteSeoMeta(matches, loaderData?.seo as SeoConfig, {
    titleWithStoreName: true,
  });
};
export default function Collections() {
  return <WeaverseContent />;
}
