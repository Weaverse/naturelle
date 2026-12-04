import { data, type LoaderFunctionArgs } from "react-router";
import { COLLECTIONS_QUERY } from "~/graphql/queries";
import { CACHE_NONE } from "~/utils/cache";
import { ensureSupportedLocale } from "~/utils/locale";
import { unwrapStorefront } from "~/utils/storefront";

export function shouldRevalidate() {
  return false;
}

export async function loader({ request, context }: LoaderFunctionArgs) {
  ensureSupportedLocale(request, context);
  const { collections } = unwrapStorefront(
    await context.storefront.graphql(COLLECTIONS_QUERY, {
      cache: CACHE_NONE,
      variables: { first: 6 },
    }),
  );

  return data(
    { collections },
    { headers: { "Cache-Control": "public, max-age=60" } },
  );
}
