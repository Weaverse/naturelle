import { flattenConnection } from "@shopify/hydrogen";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data } from "react-router";
import type { BlogQuery } from "storefront-api.generated";
import invariant from "tiny-invariant";
import { redirectIfHandleIsLocalized } from "~/.server/redirect";
import { seoPayload } from "~/.server/seo";
import { BLOGS_PAGE_QUERY } from "~/graphql/queries";
import { CACHE_DEFAULT, routeHeaders } from "~/utils/cache";
import { PAGINATION_SIZE } from "~/utils/const";
import { intlLocale } from "~/utils/locale";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { unwrapStorefront } from "~/utils/storefront";
import { getRouteSeoMeta, type SeoConfig } from "~/utils/seo-meta";
import { WeaverseContent } from "~/weaverse";

export const headers = routeHeaders;
export const shouldRevalidate = skipRevalidationForCartActions;

export const loader = async (args: LoaderFunctionArgs) => {
  let { params, request, context } = args;
  const { language, country } = context.storefront.i18n;

  invariant(params.blogHandle, "Missing blog handle");

  const { blog } = unwrapStorefront<BlogQuery>(
    await context.storefront.graphql(BLOGS_PAGE_QUERY, {
      variables: {
        blogHandle: params.blogHandle,
        pageBy: PAGINATION_SIZE,
      },
      cache: CACHE_DEFAULT,
    }),
  );

  if (!blog?.articles) {
    throw new Response("Not found", { status: 404 });
  }

  // Redirect if handle is localized
  redirectIfHandleIsLocalized(request, {
    handle: params.blogHandle,
    data: blog,
  });

  const articles = flattenConnection(blog.articles).map((article) => {
    const publishedAt = article?.publishedAt;
    return {
      ...article,
      publishedAt: publishedAt
        ? new Intl.DateTimeFormat(intlLocale({ language, country }), {
            year: "numeric",
            month: "long",
            day: "numeric",
            timeZone: "UTC",
          }).format(new Date(publishedAt))
        : "",
    };
  });

  const seo = seoPayload.blog({ blog, url: request.url });

  const weaverseData = await context.weaverse.loadPage({
    type: "BLOG",
    handle: params.blogHandle,
  });
  return data({
    blog,
    articles,
    seo,
    weaverseData,
  });
};

export const meta: MetaFunction<typeof loader> = ({ loaderData, matches }) => {
  return getRouteSeoMeta(matches, loaderData?.seo as SeoConfig);
};
export default function Blogs() {
  return (
    <div>
      <WeaverseContent />
    </div>
  );
}
