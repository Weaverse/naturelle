import { gql } from "@shopify/hydrogen";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import {
  data,
  type LoaderFunctionArgs,
  type MetaFunction,
  useLoaderData,
} from "react-router";
import { Link } from "~/components/link";
import { Pagination } from "~/components/pagination";
import { CACHE_DEFAULT } from "~/utils/cache";
import { getPaginationVariables } from "~/utils/pagination";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { getRouteSeoMeta } from "~/utils/seo-meta";
import { unwrapStorefront } from "~/utils/storefront";
import { WeaverseContent } from "~/weaverse";

export const shouldRevalidate = skipRevalidationForCartActions;

export const meta: MetaFunction<typeof loader> = ({ loaderData, matches }) => {
  return getRouteSeoMeta(
    matches,
    { title: "Blogs", url: loaderData?.url },
    { titleWithStoreName: true },
  );
};

export const loader = async ({ request, context }: LoaderFunctionArgs) => {
  const paginationVariables = getPaginationVariables(request, {
    pageBy: 10,
  });

  const { blogs } = unwrapStorefront(
    await context.storefront.graphql(BLOGS_QUERY, {
      variables: paginationVariables,
      cache: CACHE_DEFAULT,
    }),
  );

  const weaverseData = await context.weaverse.loadPage({ type: "BLOG" });
  return data({
    blogs,
    url: request.url,
    weaverseData,
  });
};

export default function Blogs() {
  const { t } = useTranslation();
  const { blogs } = useLoaderData<typeof loader>();

  return (
    <>
      <div className="blogs">
        <h1>{t("blog.title")}</h1>
        <div className="blogs-grid">
          <Pagination connection={blogs}>
            {({ nodes, isLoading, PreviousLink, NextLink }) => {
              return (
                <>
                  <PreviousLink>
                    {isLoading ? (
                      t("system.loading")
                    ) : (
                      <span>↑ {t("blog.loadPrevious")}</span>
                    )}
                  </PreviousLink>
                  {nodes.map((blog: any) => {
                    return (
                      <Link
                        className="blog"
                        key={blog.handle}
                        prefetch="intent"
                        to={`/blogs/${blog.handle}`}
                      >
                        <h2>{blog.title}</h2>
                      </Link>
                    );
                  })}
                  <NextLink>
                    {isLoading ? (
                      t("system.loading")
                    ) : (
                      <span>{t("blog.loadMore")} ↓</span>
                    )}
                  </NextLink>
                </>
              );
            }}
          </Pagination>
        </div>
      </div>
      <WeaverseContent />
    </>
  );
}

// NOTE: https://shopify.dev/docs/api/storefront/latest/objects/blog
const BLOGS_QUERY = gql(`
  query Blogs(
    $country: CountryCode
    $endCursor: String
    $first: Int
    $language: LanguageCode
    $last: Int
    $startCursor: String
  ) @inContext(country: $country, language: $language) {
    blogs(
      first: $first,
      last: $last,
      before: $startCursor,
      after: $endCursor
    ) {
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
      nodes {
        title
        handle
        seo {
          title
          description
        }
      }
    }
  }
`);
