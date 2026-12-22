import { flattenConnection } from "@shopify/hydrogen";
import type { CustomerAddressInput } from "@shopify/hydrogen/customer-account-api-types";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useEffect, useState } from "react";
import {
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  type MetaFunction,
  data as response,
  useFetcher,
  useLoaderData,
  useOutletContext,
} from "react-router";
import Addresses from "~/components/account/addresses";
import { Button } from "~/components/button";
import { IconClose } from "~/components/icon";
import { Input } from "~/components/input";
import { Link } from "~/components/link";
import { Pagination } from "~/components/pagination";
import { ShopifyImage as Image } from "~/components/shopify-image";
import {
  CREATE_ADDRESS_MUTATION,
  DELETE_ADDRESS_MUTATION,
  UPDATE_ADDRESS_MUTATION,
} from "~/graphql/customer-account/customer-address-mutations";
import { CUSTOMER_ORDERS_QUERY } from "~/graphql/customer-account/customer-orders-query";
import { useRootLoaderData } from "~/root";
import { getPaginationVariables } from "~/utils/pagination";
import { DEFAULT_LOCALE } from "~/utils/const";
import { formatDate, usePrefixPathWithLocale } from "~/utils/locale";
import {
  ADDRESS_ERROR_CODES,
  scopeAddressActionError,
} from "~/utils/address-errors";
import type {
  CustomerFragment,
  CustomerOrdersFragment,
  OrderItemFragment,
} from "~/types/customer-account";

export const meta: MetaFunction = () => {
  return [{ title: "Orders" }];
};

export async function loader({ request, context }: LoaderFunctionArgs) {
  const paginationVariables = getPaginationVariables(request, {
    pageBy: 20,
  });
  const { data, errors } = await context.customerAccount.graphql(
    CUSTOMER_ORDERS_QUERY,
    {
      variables: {
        ...paginationVariables,
      },
    },
  );

  if (errors?.length || !data?.customer) {
    throw new Error("Customer orders not found");
  }

  return response({ customer: data.customer });
}

export async function action({ request, context }: ActionFunctionArgs) {
  const { customerAccount } = context;
  let addressId: string | null = null;

  try {
    const form = await request.formData();

    addressId = form.has("addressId") ? String(form.get("addressId")) : null;
    if (!addressId) {
      throw new Error("You must provide an address id.");
    }

    // this will ensure redirecting to login never happen for mutatation
    const isLoggedIn = await customerAccount.isLoggedIn();
    if (!isLoggedIn) {
      return response(
        { error: { [addressId]: "Unauthorized" } },
        { status: 401 },
      );
    }

    switch (request.method) {
      case "POST": {
        const { address, defaultAddress } = parseAddressForm(form);
        // handle new address creation
        try {
          const { data, errors } = await customerAccount.graphql(
            CREATE_ADDRESS_MUTATION,
            {
              variables: { address, defaultAddress },
            },
          );

          if (errors?.length) {
            throw new Error(errors[0].message);
          }

          if (data?.customerAddressCreate?.userErrors?.length) {
            throw new Error(data?.customerAddressCreate?.userErrors[0].message);
          }

          if (!data?.customerAddressCreate?.customerAddress) {
            throw new Error("Customer address create failed.");
          }

          return response({
            error: null,
            createdAddress: data?.customerAddressCreate?.customerAddress,
            defaultAddress,
          });
        } catch (error: unknown) {
          return response(
            { error: scopeAddressActionError(error, addressId) },
            { status: 400 },
          );
        }
      }

      case "PUT": {
        const { address, defaultAddress } = parseAddressForm(form);
        // handle address updates
        try {
          const { data, errors } = await customerAccount.graphql(
            UPDATE_ADDRESS_MUTATION,
            {
              variables: {
                address,
                addressId: decodeURIComponent(addressId),
                defaultAddress: defaultAddress || null,
              },
            },
          );

          if (errors?.length) {
            throw new Error(errors[0].message);
          }

          if (data?.customerAddressUpdate?.userErrors?.length) {
            throw new Error(data?.customerAddressUpdate?.userErrors[0].message);
          }

          if (!data?.customerAddressUpdate?.customerAddress) {
            throw new Error("Customer address update failed.");
          }

          return response({
            error: null,
            updatedAddress: address,
            defaultAddress,
          });
        } catch (error: unknown) {
          return response(
            { error: scopeAddressActionError(error, addressId) },
            { status: 400 },
          );
        }
      }

      case "DELETE": {
        // handles address deletion
        try {
          const { data, errors } = await customerAccount.graphql(
            DELETE_ADDRESS_MUTATION,
            {
              variables: { addressId: decodeURIComponent(addressId) },
            },
          );

          if (errors?.length) {
            throw new Error(errors[0].message);
          }

          if (data?.customerAddressDelete?.userErrors?.length) {
            throw new Error(data?.customerAddressDelete?.userErrors[0].message);
          }

          if (!data?.customerAddressDelete?.deletedAddressId) {
            throw new Error("Customer address delete failed.");
          }

          return response({ error: null, deletedAddress: addressId });
        } catch (error: unknown) {
          return response(
            { error: scopeAddressActionError(error, addressId) },
            { status: 400 },
          );
        }
      }

      default: {
        return response(
          { error: { [addressId]: "Method not allowed" } },
          { status: 405 },
        );
      }
    }
  } catch (error: unknown) {
    const actionError = addressId
      ? scopeAddressActionError(error, addressId)
      : error instanceof Error
        ? error.message
        : error;
    return response({ error: actionError }, { status: 400 });
  }
}

const ADDRESS_INPUT_KEYS = [
  "address1",
  "address2",
  "city",
  "company",
  "firstName",
  "lastName",
  "phoneNumber",
  "zoneCode",
  "zip",
] as const satisfies readonly (keyof CustomerAddressInput)[];

function parseAddressForm(form: FormData) {
  const defaultAddress = form.get("defaultAddress") === "on";
  const address: CustomerAddressInput = {};

  for (const key of ADDRESS_INPUT_KEYS) {
    const value = form.get(key);
    if (typeof value === "string") {
      address[key] = normalizeAddressValue(key, value);
    }
  }

  const countryCode = String(form.get("countryCode") ?? "")
    .trim()
    .toUpperCase();
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    throw new Error(ADDRESS_ERROR_CODES.invalidCountryCode);
  }
  address.countryCode = countryCode as NonNullable<
    CustomerAddressInput["countryCode"]
  >;

  return { address, defaultAddress };
}

function normalizeAddressValue(
  key: (typeof ADDRESS_INPUT_KEYS)[number],
  value: string,
) {
  const normalizedValue = value.trim();
  if (key !== "zoneCode") {
    return normalizedValue;
  }

  return normalizedValue.toUpperCase();
}

export default function Account() {
  const { customer } = useLoaderData<{ customer: CustomerOrdersFragment }>();
  const { t } = useTranslation();
  const { orders } = customer;
  return (
    <div className="flex flex-col gap-10">
      <section className="orders flex flex-col gap-4">
        <h2 className="text-[31px] leading-[1.1]">{t("account.orders")}</h2>
        {orders.nodes.length ? (
          <OrdersTable orders={orders} />
        ) : (
          <EmptyOrders />
        )}
      </section>
      <AccountProfile />
      <Addresses />
    </div>
  );
}

function OrdersTable({ orders }: Pick<CustomerOrdersFragment, "orders">) {
  const { t } = useTranslation();
  return (
    <div className="account-orders grid grid-cols-1 gap-5 md:grid-cols-2">
      {orders?.nodes.length ? (
        <Pagination connection={orders}>
          {({ nodes, isLoading, PreviousLink, NextLink }) => {
            return (
              <>
                <PreviousLink>
                  {isLoading ? (
                    t("system.loading")
                  ) : (
                    <span>↑ {t("account.loadPrevious")}</span>
                  )}
                </PreviousLink>
                {nodes.map((order) => {
                  return <OrderItem key={order.id} order={order} />;
                })}
                <NextLink>
                  {isLoading ? (
                    t("system.loading")
                  ) : (
                    <span>{t("account.loadMore")} ↓</span>
                  )}
                </NextLink>
              </>
            );
          }}
        </Pagination>
      ) : (
        <EmptyOrders />
      )}
    </div>
  );
}

function EmptyOrders() {
  const { t } = useTranslation();
  return (
    <div>
      <p>{t("account.noOrders")}</p>
      <br />
      <p>
        <Link to="/collections">{t("account.startShopping")} →</Link>
      </p>
    </div>
  );
}

function OrderItem({ order }: { order: OrderItemFragment }) {
  const { t } = useTranslation();
  const locale = useRootLoaderData()?.selectedLocale ?? DEFAULT_LOCALE;
  const fulfillmentStatus = flattenConnection(order.fulfillments)[0]?.status;
  let item = order.lineItems.nodes[0];
  let length = order.lineItems.nodes.length;
  let image = item?.image;
  let title = item?.title;
  if (length > 1) {
    title = `${item?.title} + ${t("orders.moreItems", { count: length - 1 })}`;
  }
  return (
    <article className="flex min-h-[206px] gap-5 rounded-[2px] border border-border-subtle p-5 max-sm:flex-col">
      <div className="h-[166px] w-[140px] shrink-0 overflow-hidden bg-background-basic max-sm:w-full">
        <Image
          data={image}
          className="h-full w-full object-cover"
          width={140}
          height={166}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-3">
        <Link to={`/account/orders/${btoa(order.id)}`}>
          <h3 className="truncate font-body text-base font-semibold leading-[1.6] tracking-[-0.16px]">
            {title}
          </h3>
        </Link>
        <div className="text-text-subtle leading-[1.6] tracking-[-0.16px]">
          <p>{t("orders.orderNumber", { number: order.number })}</p>
          <p>{formatDate(order.processedAt, locale)}</p>
        </div>

        <p className="w-fit rounded-sm bg-label-soldout-background px-2.5 py-1 text-sm leading-[1.6] tracking-[-0.14px] text-text-inverse">
          {order.financialStatus}
        </p>
        <Link
          className="w-fit text-text-subtle underline underline-offset-2"
          to={`/account/orders/${btoa(order.id)}`}
        >
          {t("account.viewDetails")}
        </Link>
      </div>
    </article>
  );
}

type ActionResponse = {
  error: string | null;
  customer: CustomerFragment | null;
};

function AccountProfile() {
  const { t } = useTranslation();
  const account = useOutletContext<{ customer: CustomerFragment }>();
  const fetcher = useFetcher<ActionResponse>();
  const profilePath = usePrefixPathWithLocale("/account/profile");
  const [isOpen, setIsOpen] = useState(false);
  const customer = fetcher.data?.customer ?? account.customer;

  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data && !fetcher.data.error) {
      setIsOpen(false);
    }
  }, [fetcher.data, fetcher.state]);

  return (
    <section className="account-profile flex flex-col gap-4">
      <h2 className="text-[31px] leading-[1.1]">{t("account.title")}</h2>
      <div className="flex flex-col gap-3 rounded-[2px] border border-border-subtle p-5 leading-[1.6] tracking-[-0.16px]">
        <div>
          <p>{t("account.firstName")}</p>
          <p className="font-semibold">{customer.firstName}</p>
        </div>
        <div>
          <p>{t("account.lastName")}</p>
          <p className="font-semibold">{customer.lastName}</p>
        </div>
        <div>
          <p>{t("account.email")}</p>
          <p className="font-semibold">{customer.emailAddress?.emailAddress}</p>
        </div>
        <button
          type="button"
          className="w-fit text-text-subtle underline underline-offset-2"
          onClick={() => setIsOpen(true)}
        >
          {t("account.edit")}
        </button>
      </div>

      <Dialog open={isOpen} onClose={setIsOpen} className="relative z-50">
        <div className="fixed inset-0 bg-text-primary/60" aria-hidden="true" />
        <div className="fixed inset-0 flex w-screen items-center justify-center overflow-y-auto p-4">
          <DialogPanel className="my-auto w-full max-w-[446px] bg-background px-6 pt-3 pb-6">
            <div className="mb-4 flex items-center gap-4">
              <DialogTitle className="flex-1 py-2.5 text-[37px] leading-[1.1]">
                {t("account.editAccount")}
              </DialogTitle>
              <button
                type="button"
                className="flex size-10 items-center justify-center"
                onClick={() => setIsOpen(false)}
              >
                <IconClose aria-label={t("accessibility.close")} />
              </button>
            </div>
            <fetcher.Form
              method="PUT"
              action={profilePath}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-3 [&_input]:rounded-xl [&_input]:bg-background-basic">
                <div className="flex flex-col gap-1">
                  <label htmlFor="profileFirstName">
                    {t("account.firstName")}
                  </label>
                  <Input
                    id="profileFirstName"
                    name="firstName"
                    autoComplete="given-name"
                    defaultValue={customer.firstName ?? ""}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="profileLastName">
                    {t("account.lastName")}
                  </label>
                  <Input
                    id="profileLastName"
                    name="lastName"
                    autoComplete="family-name"
                    defaultValue={customer.lastName ?? ""}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="profileEmail">{t("account.email")}</label>
                  <Input
                    id="profileEmail"
                    defaultValue={customer.emailAddress?.emailAddress ?? ""}
                    readOnly
                    type="email"
                  />
                </div>
              </div>
              {fetcher.data?.error ? (
                <p className="text-sm text-text-primary" role="alert">
                  {fetcher.data.error}
                </p>
              ) : null}
              <div className="flex justify-end gap-3 pt-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsOpen(false)}
                >
                  {t("account.cancel")}
                </Button>
                <Button
                  type="submit"
                  loading={fetcher.state !== "idle"}
                  disabled={fetcher.state !== "idle"}
                >
                  {t("account.save")}
                </Button>
              </div>
            </fetcher.Form>
          </DialogPanel>
        </div>
      </Dialog>
    </section>
  );
}
