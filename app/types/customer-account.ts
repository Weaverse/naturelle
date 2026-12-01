import type { CustomerAccountDocument } from "@shopify/hydrogen/customer-account";
import { type CUSTOMER_DETAILS_QUERY } from "~/graphql/customer-account/customer-details-query";
import { type CUSTOMER_ORDER_QUERY } from "~/graphql/customer-account/customer-order-query";
import { type CUSTOMER_ORDERS_QUERY } from "~/graphql/customer-account/customer-orders-query";

type ResultOf<Doc> =
  Doc extends CustomerAccountDocument<infer Result, infer _Variables, string>
    ? Result
    : never;

type CustomerDetailsResult = ResultOf<typeof CUSTOMER_DETAILS_QUERY>;
export type CustomerFragment = NonNullable<CustomerDetailsResult["customer"]>;
export type AddressFragment = CustomerFragment["addresses"]["nodes"][number];

type CustomerOrdersResult = ResultOf<typeof CUSTOMER_ORDERS_QUERY>;
export type CustomerOrdersFragment = NonNullable<
  CustomerOrdersResult["customer"]
>;
export type OrderItemFragment =
  CustomerOrdersFragment["orders"]["nodes"][number];

type CustomerOrderResult = ResultOf<typeof CUSTOMER_ORDER_QUERY>;
export type OrderFragment = Extract<
  NonNullable<CustomerOrderResult["order"]>,
  { __typename: "Order" }
>;
export type OrderLineItemFullFragment =
  OrderFragment["lineItems"]["nodes"][number];
