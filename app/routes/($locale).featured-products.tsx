import { data, type LoaderFunctionArgs } from "react-router";
import invariant from "tiny-invariant";
import { FEATURED_ITEMS_QUERY } from "~/graphql/queries";
import { CACHE_DEFAULT } from "~/utils/cache";
import { ensureSupportedLocale } from "~/utils/locale";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { unwrapStorefront } from "~/utils/storefront";

export const shouldRevalidate = skipRevalidationForCartActions;

export async function loader({ request, context }: LoaderFunctionArgs) {
  ensureSupportedLocale(request, context);
  const { storefront } = context;
  return data(await getFeaturedData(storefront));
}

export async function getFeaturedData(
  storefront: LoaderFunctionArgs["context"]["storefront"],
  variables: { pageBy?: number } = {},
) {
  const response = unwrapStorefront(
    await storefront.graphql(FEATURED_ITEMS_QUERY, {
      variables: { pageBy: 12, ...variables },
      cache: CACHE_DEFAULT,
    }),
  );

  invariant(response, "No featured items data returned from Shopify API");

  return response;
}

export type FeaturedData = Awaited<ReturnType<typeof getFeaturedData>>;
