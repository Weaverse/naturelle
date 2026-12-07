import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data } from "react-router";
import type { ArticleDetailsQuery } from "storefront-api.generated";
import invariant from "tiny-invariant";
import { redirectIfHandleIsLocalized } from "~/.server/redirect";
import { seoPayload } from "~/.server/seo";
import { ARTICLE_QUERY } from "~/graphql/queries";
import { CACHE_DEFAULT, routeHeaders } from "~/utils/cache";
import { intlLocale } from "~/utils/locale";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { unwrapStorefront } from "~/utils/storefront";
import { getRouteSeoMeta, type SeoConfig } from "~/utils/seo-meta";
import { WeaverseContent } from "~/weaverse";

export const headers = routeHeaders;
export const shouldRevalidate = skipRevalidationForCartActions;

export async function loader(args: LoaderFunctionArgs) {
  let { request, params, context } = args;
  const { language, country } = context.storefront.i18n;

  invariant(params.blogHandle, "Missing blog handle");
  invariant(params.articleHandle, "Missing article handle");

  const [shopAndBlog, weaverseData] = await Promise.all([
    context.storefront
      .graphql(ARTICLE_QUERY, {
        variables: {
          blogHandle: params.blogHandle,
          articleHandle: params.articleHandle,
        },
        cache: CACHE_DEFAULT,
      })
      .then(unwrapStorefront<ArticleDetailsQuery>),
    context.weaverse.loadPage({
      type: "ARTICLE",
      handle: params.articleHandle,
    }),
  ]);

  const { blog } = shopAndBlog;

  if (!blog?.articleByHandle) {
    throw new Response(null, { status: 404 });
  }

  const article = blog.articleByHandle;

  // Redirect if handles are localized
  redirectIfHandleIsLocalized(
    request,
    { handle: params.blogHandle, data: blog },
    { handle: params.articleHandle, data: article },
  );
  const articles = blog.articles.nodes;
  const currentArticleIndex = articles.findIndex(
    (art) => art?.handle === params.articleHandle,
  );
  const previousArticle =
    currentArticleIndex > 0 ? articles[currentArticleIndex - 1] : null;
  const nextArticle =
    currentArticleIndex >= 0 && currentArticleIndex < articles.length - 1
      ? articles[currentArticleIndex + 1]
      : null;
  const relatedArticles = articles.filter(
    (art: any) => art?.handle !== params?.articleHandle,
  );

  const formattedDate = new Intl.DateTimeFormat(
    intlLocale({ language, country }),
    {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    },
  ).format(new Date(article.publishedAt));

  const seo = seoPayload.article({ article, url: request.url });

  return data({
    article,
    articleUrl: request.url,
    previousArticle,
    nextArticle,
    blog: {
      handle: params.blogHandle,
    },
    relatedArticles,
    formattedDate,
    seo,
    weaverseData,
  });
}

export const meta: MetaFunction<typeof loader> = ({ loaderData, matches }) => {
  return getRouteSeoMeta(matches, loaderData?.seo as SeoConfig);
};
export default function Article() {
  return <WeaverseContent />;
}
