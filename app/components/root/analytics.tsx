import { AnalyticsEvent, type AnalyticsCart } from "@shopify/hydrogen";
import { useEffect } from "react";
import { useRouteLoaderData } from "react-router";
import type { RootLoader } from "~/root";
import { useNonce } from "~/utils/csp";

const GTM_FALLBACK_DELAY_MS = 8000;
const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/i;
const GTM_SCRIPT_ID = "google-tag-manager";
const INTENT_EVENTS = ["pointerdown", "keydown", "touchstart", "scroll"];
let gtmDestinationAdded = false;

function getDataLayer() {
  const target = window as typeof window & { dataLayer?: unknown[] };
  target.dataLayer ??= [];
  return target.dataLayer;
}

export function trackCheckoutStarted() {
  if (!canLoadGtm()) {
    return;
  }
  getDataLayer().push({ event: "checkout_started" });
}

function addGtmDestination() {
  const bus = window.Shopify?.analytics;
  if (gtmDestinationAdded || !bus) {
    return;
  }
  gtmDestinationAdded = true;
  bus.addDestination({
    name: "gtm",
    setup({ subscribe }) {
      subscribe(AnalyticsEvent.PAGE_VIEWED, (data) => {
        getDataLayer().push({
          event: "page_viewed",
          page_path: getSafePath(data.url),
        });
      });
      subscribe(AnalyticsEvent.PRODUCT_VIEWED, (data) => {
        const product = data.products?.[0];
        getDataLayer().push({
          event: "product_viewed",
          product_id: product?.id,
          product_name: product?.title,
          product_price: product?.price?.amount,
        });
      });
      subscribe(AnalyticsEvent.COLLECTION_VIEWED, (data) => {
        getDataLayer().push({
          event: "collection_viewed",
          collection_handle: data.collection?.handle,
        });
      });
      subscribe(AnalyticsEvent.CART_VIEWED, (data) => {
        getDataLayer().push({
          event: "cart_viewed",
          cart_total: getCartTotal(data.cart),
          cart_total_quantity: getCartQuantity(data.cart),
        });
      });
      subscribe(AnalyticsEvent.CART_UPDATED, (data) => {
        getDataLayer().push({
          event: "cart_updated",
          cart_total: getCartTotal(data.cart),
          cart_total_quantity: getCartQuantity(data.cart),
        });
      });
      subscribe(AnalyticsEvent.PRODUCT_ADD_TO_CART, () => {
        getDataLayer().push({ event: "add_to_cart" });
      });
      subscribe(AnalyticsEvent.PRODUCT_REMOVED_FROM_CART, () => {
        getDataLayer().push({ event: "remove_from_cart" });
      });
      subscribe(AnalyticsEvent.SEARCH_VIEWED, () => {
        getDataLayer().push({ event: "search_viewed" });
      });
    },
  });
}

function getCartTotal(cart: AnalyticsCart | null) {
  const total = cart?.cost?.totalAmount as { amount?: string } | undefined;
  return total?.amount;
}

function getCartQuantity(cart: AnalyticsCart | null) {
  if (!cart) {
    return undefined;
  }
  const lines =
    cart.lines.nodes ?? cart.lines.edges?.map(({ node }) => node) ?? [];
  return lines.reduce((total, line) => total + line.quantity, 0);
}

function canLoadGtm() {
  return (
    window.Shopify?.customerPrivacy?.analyticsProcessingAllowed?.() === true
  );
}

export function CustomAnalytics(): null {
  const nonce = useNonce();
  const rootData = useRouteLoaderData<RootLoader>("root");
  const id = rootData?.googleGtmID?.trim();

  useEffect(() => {
    if (!(id && GTM_ID_PATTERN.test(id))) {
      return;
    }
    getDataLayer();
    addGtmDestination();
  }, [id]);

  useEffect(() => {
    if (!(id && GTM_ID_PATTERN.test(id))) {
      return;
    }

    let didLoad = Boolean(document.getElementById(GTM_SCRIPT_ID));
    let didSchedule = false;
    let fallbackTimer: number | undefined;

    function cleanupIntentEvents() {
      for (const event of INTENT_EVENTS) {
        window.removeEventListener(event, loadGtm);
      }
      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = undefined;
      }
    }

    function loadGtm() {
      cleanupIntentEvents();
      didSchedule = false;
      if (didLoad || !canLoadGtm()) {
        return;
      }

      didLoad = true;
      getDataLayer().push({ "gtm.start": Date.now(), event: "gtm.js" });

      const script = document.createElement("script");
      script.async = true;
      script.id = GTM_SCRIPT_ID;
      script.nonce = nonce;
      script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
      document.head.appendChild(script);
    }

    function scheduleGtm() {
      if (didLoad || didSchedule || !canLoadGtm()) {
        return;
      }
      didSchedule = true;
      for (const event of INTENT_EVENTS) {
        window.addEventListener(event, loadGtm, {
          once: true,
          passive: true,
        });
      }
      fallbackTimer = window.setTimeout(loadGtm, GTM_FALLBACK_DELAY_MS);
    }

    document.addEventListener("shopifyCustomerPrivacyApiLoaded", scheduleGtm);
    document.addEventListener("visitorConsentCollected", scheduleGtm);
    scheduleGtm();

    return () => {
      cleanupIntentEvents();
      document.removeEventListener(
        "shopifyCustomerPrivacyApiLoaded",
        scheduleGtm,
      );
      document.removeEventListener("visitorConsentCollected", scheduleGtm);
    };
  }, [id, nonce]);

  return null;
}

function getSafePath(url: unknown) {
  if (typeof url !== "string" || !url) {
    return undefined;
  }
  try {
    return new URL(url, window.location.origin).pathname;
  } catch {
    return undefined;
  }
}
