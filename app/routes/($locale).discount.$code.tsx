import { createCartCookie, getCartId, gql } from "@shopify/hydrogen";
import { type LoaderFunctionArgs, redirect } from "react-router";
import { ensureSupportedLocale, prefixPathWithLocale } from "~/utils/locale";
import { safeRedirectPath } from "~/utils/misc";

const CART_CREATE_WITH_DISCOUNT = gql(`
  mutation NaturelleDiscountCartCreate(
    $input: CartInput!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cartCreate(input: $input) {
      cart { id }
      userErrors { message }
    }
  }
`);

const CART_DISCOUNT_UPDATE = gql(`
  mutation NaturelleDiscountCartUpdate(
    $cartId: ID!
    $discountCodes: [String!]!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
      cart { id }
      userErrors { message }
    }
  }
`);

export async function loader({ request, context, params }: LoaderFunctionArgs) {
  ensureSupportedLocale(request, context);
  const url = new URL(request.url);
  const redirectParam =
    url.searchParams.get("redirect") ||
    url.searchParams.get("return_to") ||
    "/";
  url.searchParams.delete("redirect");
  url.searchParams.delete("return_to");
  const fallback = prefixPathWithLocale(
    "/",
    context.localization.selectedLocale,
  );
  const redirectPath = prefixPathWithLocale(
    safeRedirectPath(redirectParam, fallback),
    context.localization.selectedLocale,
  );
  const target = new URL(redirectPath, request.url);
  for (const [key, value] of url.searchParams) {
    target.searchParams.append(key, value);
  }
  const redirectUrl = `${target.pathname}${target.search}${target.hash}`;
  if (!params.code) {
    return redirect(redirectUrl);
  }

  const existingCartId = getCartId(request);
  let cartId: string | undefined;
  if (existingCartId) {
    const result = await context.storefront.graphql(CART_DISCOUNT_UPDATE, {
      variables: { cartId: existingCartId, discountCodes: [params.code] },
    });
    if (result.errors) {
      throw new Error(result.errors[0].message);
    }
    cartId = result.data?.cartDiscountCodesUpdate?.cart?.id;
  } else {
    const result = await context.storefront.graphql(CART_CREATE_WITH_DISCOUNT, {
      variables: {
        input: {
          discountCodes: [params.code],
          buyerIdentity: { countryCode: context.storefront.locale.country },
        },
      },
    });
    if (result.errors) {
      throw new Error(result.errors[0].message);
    }
    cartId = result.data?.cartCreate?.cart?.id;
  }

  return redirect(redirectUrl, {
    status: 303,
    headers: cartId ? { "Set-Cookie": createCartCookie(cartId) } : undefined,
  });
}
