import { FileTextIcon } from "@phosphor-icons/react";
import { gql } from "@shopify/hydrogen";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import {
  data,
  type LoaderFunctionArgs,
  type MetaFunction,
  useLoaderData,
} from "react-router";
import { BreadCrumb } from "~/components/breadcrumb";
import { Link } from "~/components/link";
import { CACHE_LONG } from "~/utils/cache";
import { skipRevalidationForCartActions } from "~/utils/revalidation";
import { getRouteSeoMeta } from "~/utils/seo-meta";
import { unwrapStorefront } from "~/utils/storefront";

export const shouldRevalidate = skipRevalidationForCartActions;

export const meta: MetaFunction<typeof loader> = ({ loaderData, matches }) => {
  return getRouteSeoMeta(
    matches,
    { title: "Policies", url: loaderData?.url },
    { titleWithStoreName: true },
  );
};

export async function loader({ context, request }: LoaderFunctionArgs) {
  const policiesData = unwrapStorefront(
    await context.storefront.graphql(POLICIES_QUERY, { cache: CACHE_LONG }),
  );
  const policies = Object.values(policiesData.shop || {});

  if (!policies.length) {
    throw new Response("No policies found", { status: 404 });
  }

  return data({ policies, url: request.url });
}

export default function Policies() {
  const { t } = useTranslation();
  const { policies } = useLoaderData<typeof loader>();

  return (
    <section className="px-5 md:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-page py-20">
        <BreadCrumb page={t("system.policies")} className="mb-4" />
        <h1 className="h4 mb-8 font-medium lg:mb-20">{t("system.policies")}</h1>
        <div className="flex flex-col gap-3">
          {policies.map((policy: any) => {
            if (!policy) {
              return null;
            }
            return (
              <Link
                key={policy.id}
                className="flex w-fit items-center gap-2 underline underline-offset-4"
                to={`/policies/${policy.handle}`}
              >
                <FileTextIcon className="h-5 w-5" />
                <span>{policy.title}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export const POLICIES_QUERY = gql(`
  fragment PolicyItem on ShopPolicy {
    id
    title
    handle
  }
  query Policies ($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    shop {
      privacyPolicy {
        ...PolicyItem
      }
      shippingPolicy {
        ...PolicyItem
      }
      termsOfService {
        ...PolicyItem
      }
      refundPolicy {
        ...PolicyItem
      }
      subscriptionPolicy {
        id
        title
        handle
      }
    }
  }
`);
