import {
  type AnalyticsCart,
  AnalyticsEvent,
  type CollectionViewPayload,
  type ProductPayload,
  type SearchViewPayload,
} from "@shopify/hydrogen";
import { useCartAnalytics } from "@shopify/hydrogen/react";
import { useEffect } from "react";
import { useLocation } from "react-router";
import type { CartData } from "~/components/cart/cart-store";

function getAnalytics() {
  return typeof window === "undefined" ? undefined : window.Shopify?.analytics;
}

function usePublishOnLocation(publish: () => void, ready = true) {
  const { pathname, search } = useLocation();
  // The route identity intentionally controls event publication.
  // oxlint-disable-next-line react/exhaustive-deps
  useEffect(() => {
    if (ready) {
      publish();
    }
  }, [pathname, search, ready]);
}

export function PageView(): null {
  usePublishOnLocation(() =>
    getAnalytics()?.publish(AnalyticsEvent.PAGE_VIEWED),
  );
  return null;
}

export function ProductView({
  products,
}: {
  products: ProductPayload[];
}): null {
  usePublishOnLocation(
    () => getAnalytics()?.publish(AnalyticsEvent.PRODUCT_VIEWED, { products }),
    products.length > 0,
  );
  return null;
}

export function CollectionView({
  collection,
}: Pick<CollectionViewPayload, "collection">): null {
  usePublishOnLocation(() =>
    getAnalytics()?.publish(AnalyticsEvent.COLLECTION_VIEWED, { collection }),
  );
  return null;
}

export function SearchView({
  searchTerm,
  searchResults,
}: Pick<SearchViewPayload, "searchTerm" | "searchResults">): null {
  usePublishOnLocation(
    () =>
      getAnalytics()?.publish(AnalyticsEvent.SEARCH_VIEWED, {
        searchTerm,
        searchResults,
      }),
    Boolean(searchTerm),
  );
  return null;
}

export function toAnalyticsCart(cart: CartData | null): AnalyticsCart | null {
  if (!cart?.id) {
    return null;
  }
  return {
    id: cart.id,
    updatedAt: cart.updatedAt,
    cost: cart.cost,
    lines: {
      nodes: cart.lines.nodes.flatMap((line) => {
        const merchandise = line.merchandise;
        const product = merchandise?.product;
        if (!merchandise?.id || !product?.id) {
          return [];
        }
        return [
          {
            id: line.id,
            quantity: line.quantity,
            merchandise: {
              id: merchandise.id,
              title: merchandise.title ?? product.title,
              sku: merchandise.sku ?? null,
              price: merchandise.price ?? line.cost.amountPerQuantity,
              product: {
                id: product.id,
                title: product.title,
                vendor: product.vendor ?? "",
                productType: product.productType ?? undefined,
                handle: product.handle,
              },
            },
          },
        ];
      }),
    },
  };
}

export function CartView({
  cart,
  ready,
}: {
  cart: CartData | null;
  ready: boolean;
}): null {
  usePublishOnLocation(
    () =>
      getAnalytics()?.publish(AnalyticsEvent.CART_VIEWED, {
        cart: toAnalyticsCart(cart),
      }),
    ready,
  );
  return null;
}

export function CartAnalytics(): null {
  useCartAnalytics();
  return null;
}
