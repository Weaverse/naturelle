import { createCartCookie, gql } from "@shopify/hydrogen";
import { type LoaderFunctionArgs, redirect } from "react-router";
import { prefixPathWithLocale } from "~/utils/locale";

const CART_CREATE = gql(`
  mutation NaturelleCartPermalinkCreate(
    $input: CartInput!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cartCreate(input: $input) {
      cart {
        id
        checkoutUrl
      }
      userErrors {
        message
      }
    }
  }
`);

export async function loader({ request, context, params }: LoaderFunctionArgs) {
  if (!params.lines) {
    return redirect(
      prefixPathWithLocale("/cart", context.localization.selectedLocale),
    );
  }

  const lines = params.lines.split(",").map((line) => {
    const [variantId, rawQuantity] = line.split(":");
    return {
      merchandiseId: `gid://shopify/ProductVariant/${variantId}`,
      quantity: Math.max(1, Number.parseInt(rawQuantity, 10) || 1),
    };
  });
  const discountCode = new URL(request.url).searchParams.get("discount");
  const result = await context.storefront.graphql(CART_CREATE, {
    variables: {
      input: {
        lines,
        discountCodes: discountCode ? [discountCode] : [],
        buyerIdentity: { countryCode: context.storefront.locale.country },
      },
    },
  });
  if (result.errors) {
    throw new Error(result.errors[0].message);
  }
  const payload = result.data?.cartCreate;
  if (payload?.userErrors.length || !payload?.cart?.checkoutUrl) {
    throw new Response("Link may be expired. Try checking the URL.", {
      status: 410,
    });
  }

  return redirect(payload.cart.checkoutUrl, {
    headers: { "Set-Cookie": createCartCookie(payload.cart.id) },
  });
}

export default function Component() {
  return null;
}
