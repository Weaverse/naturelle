import { useTranslation } from "@weaverse/hydrogen/react-router";
import {
  type LoaderFunctionArgs,
  Outlet,
  data as response,
  useLoaderData,
  useLocation,
} from "react-router";
import { CUSTOMER_DETAILS_QUERY } from "~/graphql/customer-account/customer-details-query";
import { IconSignOut } from "~/components/icon";
import { usePrefixPathWithLocale } from "~/utils/locale";
import { skipRevalidationForCartActions } from "~/utils/revalidation";

export const shouldRevalidate = skipRevalidationForCartActions;

export async function loader({ context }: LoaderFunctionArgs) {
  const { data, errors } = await context.customerAccount.graphql(
    CUSTOMER_DETAILS_QUERY,
  );

  if (errors?.length || !data?.customer) {
    throw new Error("Customer not found");
  }

  return response(
    { customer: data.customer },
    {
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    },
  );
}

export default function AccountLayout() {
  const { t } = useTranslation();
  const { customer } = useLoaderData<typeof loader>();
  const { pathname } = useLocation();
  const isOrderDetail = /\/account\/orders\/[^/]+\/?$/.test(pathname);

  return (
    <main className="account mx-auto flex w-full max-w-[984px] flex-col gap-8 px-5 pt-10 pb-20 md:px-8">
      {!isOrderDetail && (
        <div className="flex flex-col items-start">
          <h1 className="text-[44px] leading-[1.1]">
            {t("account.myAccount")}
          </h1>
          <Logout />
        </div>
      )}
      <Outlet context={{ customer }} />
    </main>
  );
}

function Logout() {
  const { t } = useTranslation();
  const returnTo = usePrefixPathWithLocale("/");
  const logoutPath = `/account/logout?return_to=${encodeURIComponent(returnTo)}`;

  return (
    <form method="POST" action={logoutPath}>
      <button
        className="flex items-center gap-1.5 text-base leading-[1.6] tracking-[-0.32px] text-text-subtle underline underline-offset-2"
        type="submit"
      >
        <IconSignOut
          aria-hidden="true"
          className="size-[18px] text-text-primary"
        />
        {t("account.logOut")}
      </button>
    </form>
  );
}
