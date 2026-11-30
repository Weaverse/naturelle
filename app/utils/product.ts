import type { MappedProductOptions } from "@shopify/hydrogen";
import type { MoneyV2 } from "@shopify/hydrogen/storefront-api-types";
import type { Storefront } from "~/.server/storefront";
import { PRODUCT_QUERY, VARIANTS_QUERY } from "~/graphql/queries";
import { CACHE_DEFAULT } from "~/utils/cache";
import { unwrapStorefront } from "~/utils/storefront";

export function hasOnlyDefaultVariant(
  productOptions: MappedProductOptions[] = [],
) {
  if (productOptions.length === 1) {
    const option = productOptions[0];
    if (option.name === "Title" && option.optionValues.length === 1) {
      const optionValue = option.optionValues[0];
      return optionValue.name === "Default Title";
    }
  }
  return false;
}

export function isNewArrival(date: string, daysOld = 30) {
  return (
    new Date(date).valueOf() >
    new Date().setDate(new Date().getDate() - daysOld).valueOf()
  );
}

export function isDiscounted(price: MoneyV2, compareAtPrice: MoneyV2) {
  if (compareAtPrice?.amount > price?.amount) {
    return true;
  }
  return false;
}

export function getSavingsPercentage(price: MoneyV2, compareAtPrice: MoneyV2) {
  const priceAmount = Number(price?.amount);
  const originalAmount = Number(compareAtPrice?.amount);

  if (!(originalAmount > priceAmount && originalAmount > 0)) {
    return null;
  }

  return Math.round(((originalAmount - priceAmount) / originalAmount) * 100);
}

export const getProductData = async (
  storefront: Storefront,
  handle: string,
  metafield: string,
) => {
  const { shop, product } = unwrapStorefront(
    await storefront.graphql(PRODUCT_QUERY, {
      variables: {
        handle,
        selectedOptions: [],
        namespace: metafield.split(".")[0],
        key: metafield.split(".")[1],
      },
      cache: CACHE_DEFAULT,
    }),
  );
  const variants = unwrapStorefront(
    await storefront.graphql(VARIANTS_QUERY, {
      variables: { handle },
      cache: CACHE_DEFAULT,
    }),
  );
  return {
    variants,
    product,
    shop,
    storeDomain: shop.primaryDomain.url,
    // recommended
  };
};

export type ProductData = Awaited<ReturnType<typeof getProductData>>;
