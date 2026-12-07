import { gql } from "@shopify/hydrogen";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data } from "react-router";
import invariant from "tiny-invariant";
import { redirectIfHandleIsLocalized } from "~/.server/redirect";
import { seoPayload } from "~/.server/seo";
import { CACHE_DEFAULT, routeHeaders } from "~/utils/cache";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { unwrapStorefront } from "~/utils/storefront";
import { getRouteSeoMeta, type SeoConfig } from "~/utils/seo-meta";
import { WeaverseContent } from "~/weaverse";

export const headers = routeHeaders;
export const shouldRevalidate = skipRevalidationForCartActions;

export async function loader({ request, params, context }: LoaderFunctionArgs) {
  invariant(params.handle, "Missing page handle");

  const [shopAndPage, weaverseData] = await Promise.all([
    context.storefront
      .graphql(PAGE_QUERY, {
        variables: { handle: params.handle },
        cache: CACHE_DEFAULT,
      })
      .then(unwrapStorefront),
    context.weaverse.loadPage({
      type: "PAGE",
      handle: params.handle,
    }),
  ]);

  const { page } = shopAndPage;

  if (!page) {
    throw new Response(null, { status: 404 });
  }

  // Redirect if handle is localized
  redirectIfHandleIsLocalized(request, { handle: params.handle, data: page });

  const seo = seoPayload.page({ page, url: request.url });

  return data({
    page,
    seo,
    weaverseData,
  });
}

export const meta: MetaFunction<typeof loader> = ({ loaderData, matches }) => {
  return getRouteSeoMeta(matches, loaderData?.seo as SeoConfig);
};
export default function Page() {
  return <WeaverseContent />;
}

const PAGE_QUERY = gql(`
  query PageDetails($language: LanguageCode, $handle: String!)
  @inContext(language: $language) {
    page(handle: $handle) {
      id
      title
      handle
      body
      seo {
        description
        title
      }
    }
  }
`);
