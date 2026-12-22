import { flattenConnection } from "@shopify/hydrogen";
import type { OrderFulfillmentStatus } from "@shopify/hydrogen/customer-account-api-types";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import type { ReactNode } from "react";
import {
  type LoaderFunctionArgs,
  type MetaFunction,
  data as response,
  redirect,
  useLoaderData,
} from "react-router";
import { Link } from "~/components/link";
import { Money } from "~/components/money";
import { ShopifyImage as Image } from "~/components/shopify-image";
import { CUSTOMER_ORDER_QUERY } from "~/graphql/customer-account/customer-order-query";
import { useRootLoaderData } from "~/root";
import type { OrderLineItemFullFragment } from "~/types/customer-account";
import { DEFAULT_LOCALE } from "~/utils/const";
import { formatDate, formatNumber, prefixPathWithLocale } from "~/utils/locale";

export const meta: MetaFunction<typeof loader> = ({ loaderData }) => {
  return [{ title: `Order ${loaderData?.order?.name}` }];
};

export async function loader({ params, context }: LoaderFunctionArgs) {
  if (!params.id) {
    return redirect(
      prefixPathWithLocale(
        "/account/orders",
        context.localization.selectedLocale,
      ),
    );
  }

  const orderId = atob(params.id);
  const { data, errors } = await context.customerAccount.graphql(
    CUSTOMER_ORDER_QUERY,
    {
      variables: { orderId },
    },
  );

  if (errors?.length || data?.order?.__typename !== "Order") {
    throw new Error("Order not found");
  }

  const { order } = data;
  const lineItems = flattenConnection(order.lineItems);
  const discountApplications = flattenConnection(order.discountApplications);
  const fulfillmentStatus = order.fulfillmentStatus;
  const firstDiscount = discountApplications[0]?.value;
  const discountValue =
    firstDiscount?.__typename === "MoneyV2" && firstDiscount;
  const discountPercentage =
    firstDiscount?.__typename === "PricingPercentageValue" &&
    firstDiscount.percentage;

  return response({
    order,
    lineItems,
    discountValue,
    discountPercentage,
    fulfillmentStatus,
  });
}

export default function OrderRoute() {
  const { t } = useTranslation();
  const locale = useRootLoaderData()?.selectedLocale ?? DEFAULT_LOCALE;
  const {
    order,
    lineItems,
    discountValue,
    discountPercentage,
    fulfillmentStatus,
  } = useLoaderData<typeof loader>();

  return (
    <article className="account-order flex flex-col gap-6">
      <div className="flex flex-col items-start gap-1">
        <h1 className="text-[44px] leading-[1.1]">
          {t("account.orderDetail")}
        </h1>
        <Link
          className="text-text-subtle tracking-[-0.32px] underline"
          to="/account"
        >
          {t("account.returnToAccount")}
        </Link>
      </div>

      <div className="flex flex-col gap-1">
        <p className="font-semibold">
          {t("account.orderNumberDetail", { number: order.name })}
        </p>
        <p className="text-text-subtle">
          {t("account.placedOn", {
            date: order.processedAt
              ? formatDate(order.processedAt, locale)
              : "",
          })}
        </p>
      </div>

      <div className="flex flex-col gap-10 desktop:flex-row desktop:gap-14">
        <div className="min-w-0 desktop:w-[678px] desktop:shrink-0">
          <div
            aria-hidden="true"
            className="flex items-center gap-5 border-border-subtle border-b pb-4 md:hidden"
          >
            <p className="min-w-0 flex-1 font-heading text-[31px] leading-[1.1]">
              {t("account.product")}
            </p>
            <p className="w-[72px] shrink-0 text-right font-heading text-[31px] leading-[1.1]">
              {t("account.total")}
            </p>
          </div>

          <div
            aria-hidden="true"
            className="hidden items-center gap-5 border-border-subtle border-b pb-4 md:flex"
          >
            <div className="flex w-[349px] shrink-0 items-center">
              <p className="font-heading whitespace-nowrap text-[31px] leading-[1.1]">
                {t("account.product")}
              </p>
            </div>
            <div className="flex min-w-0 flex-1 items-center">
              <p className="font-heading whitespace-nowrap text-[31px] leading-[1.1]">
                {t("product.price")}
              </p>
            </div>
            <div className="flex min-w-0 flex-1 items-center justify-center">
              <p className="font-heading whitespace-nowrap text-[31px] leading-[1.1]">
                {t("account.quantity")}
              </p>
            </div>
            <div className="flex min-w-0 flex-1 items-center justify-end">
              <p className="font-heading whitespace-nowrap text-[31px] leading-[1.1]">
                {t("account.total")}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4 py-4">
            {lineItems.map((lineItem) => (
              <OrderLine key={lineItem.id} lineItem={lineItem} />
            ))}
          </div>

          <div className="flex justify-end border-border-subtle border-y py-4 md:border-b-0 md:pb-0">
            <div className="flex w-full flex-col gap-3 md:w-[221px]">
              {(discountValue?.amount || discountPercentage) && (
                <SummaryRow label={t("account.discount")}>
                  {discountPercentage ? (
                    <span>
                      -
                      {t("orders.percentageOff", {
                        percentage: formatNumber(discountPercentage, locale),
                      })}
                    </span>
                  ) : (
                    discountValue && (
                      <span className="flex">
                        -<Money as="span" data={discountValue} />
                      </span>
                    )
                  )}
                </SummaryRow>
              )}
              <SummaryRow label={t("account.subtotal")}>
                {order.subtotal && <Money as="span" data={order.subtotal} />}
              </SummaryRow>
              <SummaryRow label={t("account.tax")}>
                {order.totalTax && <Money as="span" data={order.totalTax} />}
              </SummaryRow>
              <SummaryRow emphasized label={t("account.total")}>
                {order.totalPrice && (
                  <Money as="span" data={order.totalPrice} />
                )}
              </SummaryRow>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-6 desktop:gap-8">
          <section className="flex flex-col gap-3 desktop:gap-4">
            <h2 className="text-[31px] leading-[1.1]">
              {t("account.shippingAddress")}
            </h2>
            {order.shippingAddress ? (
              <address className="flex flex-col gap-1 not-italic">
                {order.shippingAddress.name && (
                  <p className="font-semibold">{order.shippingAddress.name}</p>
                )}
                <div className="text-text-subtle">
                  {order.shippingAddress.formatted?.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </address>
            ) : (
              <p className="text-text-subtle">
                {t("account.noShippingAddress")}
              </p>
            )}
          </section>

          <section className="flex flex-col items-start gap-3 desktop:gap-4">
            <h2 className="text-[31px] leading-[1.1]">{t("account.status")}</h2>
            <span className="rounded-sm bg-label-soldout-background px-2.5 py-1 text-sm leading-[1.6] tracking-[-0.14px] text-text-inverse">
              {t(FULFILLMENT_STATUS_KEYS[fulfillmentStatus])}
            </span>
          </section>
        </div>
      </div>
    </article>
  );
}

function OrderLine({ lineItem }: { lineItem: OrderLineItemFullFragment }) {
  const { t } = useTranslation();

  return (
    <div className="flex items-stretch gap-5 md:items-center">
      <div className="flex min-w-0 flex-1 items-stretch gap-5 md:w-[349px] md:flex-none">
        <div className="w-[92px] shrink-0 self-stretch md:size-24 md:self-auto">
          {lineItem.image ? (
            <Image
              className="h-full w-full object-cover"
              data={lineItem.image}
              height={96}
              width={96}
            />
          ) : (
            <div className="h-full w-full bg-background-basic" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 md:gap-1">
          <p className="wrap-anywhere font-semibold md:font-normal">
            {lineItem.title}
          </p>
          {lineItem.variantTitle && (
            <p className="wrap-anywhere text-text-subtle md:text-sm">
              {lineItem.variantTitle}
            </p>
          )}
          <div className="md:hidden">
            <p>
              {t("account.quantityShort")}: {lineItem.quantity}
            </p>
            {lineItem.price && <Money as="p" data={lineItem.price} />}
          </div>
        </div>
      </div>

      <div className="hidden md:contents">
        <LabeledValue label={t("product.price")}>
          {lineItem.price && (
            <Money as="span" data={lineItem.price} withoutCurrency />
          )}
        </LabeledValue>
        <LabeledValue alignment="center" label={t("account.quantity")}>
          {lineItem.quantity}
        </LabeledValue>
        <LabeledValue alignment="end" label={t("account.total")}>
          {lineItem.totalPrice && (
            <Money
              as="span"
              className="font-semibold"
              data={lineItem.totalPrice}
            />
          )}
        </LabeledValue>
      </div>

      <div className="w-[72px] shrink-0 text-right md:hidden">
        <span className="sr-only">{t("account.total")}: </span>
        {lineItem.totalPrice && (
          <Money
            as="span"
            className="font-semibold"
            data={lineItem.totalPrice}
          />
        )}
      </div>
    </div>
  );
}

function LabeledValue({
  alignment = "start",
  children,
  label,
}: {
  alignment?: "center" | "end" | "start";
  children: ReactNode;
  label: string;
}) {
  const alignmentClass = {
    center: "md:justify-center",
    end: "md:justify-end",
    start: "md:justify-start",
  }[alignment];

  return (
    <div
      className={`flex items-baseline justify-between gap-4 md:min-w-0 md:flex-1 md:items-center md:gap-0 ${alignmentClass}`}
    >
      <span className="text-sm text-text-subtle md:sr-only">{label}</span>
      <span>{children}</span>
    </div>
  );
}

function SummaryRow({
  children,
  emphasized = false,
  label,
}: {
  children: ReactNode;
  emphasized?: boolean;
  label: string;
}) {
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_auto] gap-2.5 md:grid-cols-[68px_1fr] md:gap-5 md:text-right ${emphasized ? "font-semibold" : ""}`}
    >
      <span>{label}</span>
      <span className="whitespace-nowrap text-right">{children}</span>
    </div>
  );
}

const FULFILLMENT_STATUS_KEYS = {
  FULFILLED: "account.fulfillmentStatuses.fulfilled",
  IN_PROGRESS: "account.fulfillmentStatuses.inProgress",
  ON_HOLD: "account.fulfillmentStatuses.onHold",
  OPEN: "account.fulfillmentStatuses.open",
  PARTIALLY_FULFILLED: "account.fulfillmentStatuses.partiallyFulfilled",
  PENDING_FULFILLMENT: "account.fulfillmentStatuses.pendingFulfillment",
  READY_FOR_DELIVERY: "account.fulfillmentStatuses.readyForDelivery",
  READY_FOR_PICKUP: "account.fulfillmentStatuses.readyForPickup",
  RESTOCKED: "account.fulfillmentStatuses.restocked",
  SCHEDULED: "account.fulfillmentStatuses.scheduled",
  UNFULFILLED: "account.fulfillmentStatuses.unfulfilled",
} as const satisfies Record<OrderFulfillmentStatus, string>;
