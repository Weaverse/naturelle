import {
  createCartServerHandlers,
  createShopifyRouteHandler,
  getCartId,
  gql,
  type ShopifyRouteHandlerContext,
  type ShopifyRouteHandlerResult,
} from "@shopify/hydrogen";
import type { CustomerSession } from "@shopify/hydrogen/customer-account";
import type { Storefront } from "~/.server/storefront";
import { CACHE_NONE } from "~/utils/cache";
import {
  CART_BUYER_IDENTITY_PATH,
  CART_CODES_PATH,
  CART_GIFT_CARDS_PATH,
} from "~/utils/cart-code";
import { applyCartCode } from "~/utils/cart-codes.server";
import { safeRedirectPath } from "~/utils/misc";

const CART_FRAGMENT = gql(`
  fragment CartFragment on Cart {
    appliedGiftCards {
      id
      lastCharacters
      amountUsed {
        amount
        currencyCode
      }
    }
    buyerIdentity {
      countryCode
      email
      phone
    }
    lines(first: 250) {
      pageInfo {
        hasNextPage
      }
      nodes {
        discountAllocations {
          discountedAmount {
            amount
            currencyCode
          }
          targetType
        }
        allDiscountAllocations: discountAllocations(lineLevelOnly: false) {
          discountedAmount {
            amount
            currencyCode
          }
          targetType
        }
        sellingPlanAllocation {
          sellingPlan {
            name
          }
        }
        merchandise {
          ... on ProductVariant {
            availableForSale
            requiresShipping
            price {
              amount
              currencyCode
            }
            compareAtPrice {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }
`);

export const cartHandlers = createCartServerHandlers({
  fragment: CART_FRAGMENT,
});

export function createAuthenticatedCartHandlers(
  customerSession: CustomerSession,
) {
  return createCartServerHandlers({
    fragment: CART_FRAGMENT,
    customerSession,
  });
}

type CartContext = ShopifyRouteHandlerContext;
type CartUserError = {
  code?: string | null;
  field?: string[] | null;
  message: string;
};

const CART_BUYER_IDENTITY_UPDATE = gql(`
  mutation NaturelleCartBuyerIdentityUpdate(
    $cartId: ID!
    $buyerIdentity: CartBuyerIdentityInput!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cartBuyerIdentityUpdate(cartId: $cartId, buyerIdentity: $buyerIdentity) {
      cart {
        checkoutUrl
      }
      userErrors {
        code
        field
        message
      }
    }
  }
`);

const CART_GIFT_CARDS_ADD = gql(`
  mutation NaturelleCartGiftCardsAdd(
    $cartId: ID!
    $giftCardCodes: [String!]!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cartGiftCardCodesAdd(cartId: $cartId, giftCardCodes: $giftCardCodes) {
      cart {
        discountCodes {
          code
          applicable
        }
        appliedGiftCards {
          id
          lastCharacters
        }
      }
      userErrors {
        code
        field
        message
      }
      warnings {
        code
        message
        target
      }
    }
  }
`);

const CART_GIFT_CARDS_REMOVE = gql(`
  mutation NaturelleCartGiftCardsRemove(
    $cartId: ID!
    $appliedGiftCardIds: [ID!]!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cartGiftCardCodesRemove(
      cartId: $cartId
      appliedGiftCardIds: $appliedGiftCardIds
    ) {
      userErrors {
        code
        field
        message
      }
    }
  }
`);

const CART_GIFT_CARDS_QUERY = gql(`
  query NaturelleCartGiftCards(
    $cartId: ID!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cart(id: $cartId) {
      discountCodes {
        code
      }
      appliedGiftCards {
        id
        lastCharacters
      }
    }
  }
`);

const CART_DISCOUNT_CODES_UPDATE = gql(`
  mutation NaturelleCartDiscountCodesUpdate(
    $cartId: ID!
    $discountCodes: [String!]!
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) {
      cart {
        discountCodes {
          code
          applicable
        }
        appliedGiftCards {
          id
          lastCharacters
        }
      }
      userErrors {
        code
        field
        message
      }
      warnings {
        code
        message
        target
      }
    }
  }
`);

function isFormRequest(request: Request) {
  const contentType = request.headers.get("Content-Type") ?? "";
  return (
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data")
  );
}

async function readRequestBody(request: Request) {
  if (isFormRequest(request)) {
    return { form: await request.formData(), json: null };
  }
  return {
    form: null,
    json: (await request.json().catch((): null => null)) as Record<
      string,
      unknown
    > | null,
  };
}

function formRedirect(
  request: Request,
  redirectTo: FormDataEntryValue | null,
): ShopifyRouteHandlerResult {
  const referrer = request.headers.get("Referer");
  const fallback = referrer ? new URL(referrer).pathname : "/";
  return {
    type: "redirect",
    location: safeRedirectPath(redirectTo, fallback),
    status: 303,
  };
}

async function updateCartCountry(
  request: Request,
  storefront: Storefront,
  countryCode = storefront.locale.country,
  customerAccessToken?: string,
  cartId = getCartId(request),
) {
  if (!cartId) {
    return [] as CartUserError[];
  }
  const result = await storefront.graphql(CART_BUYER_IDENTITY_UPDATE, {
    variables: {
      cartId,
      buyerIdentity: customerAccessToken
        ? { countryCode, customerAccessToken }
        : { countryCode },
    },
  });
  if (result.errors) {
    throw new Error(result.errors[0].message);
  }
  return (result.data?.cartBuyerIdentityUpdate?.userErrors ??
    []) as CartUserError[];
}

/**
 * Naturelle-specific cart endpoints that Hydrogen's standard handlers do not
 * cover yet. Register these before `cartHandlers` so market identity is synced
 * before every mutation and gift cards remain supported.
 */
export function createNaturelleCartHandlers({
  getCustomerAccessToken,
  cartServerHandlers = cartHandlers,
}: {
  getCustomerAccessToken: () => Promise<string | undefined>;
  cartServerHandlers?:
    | typeof cartHandlers
    | ReturnType<typeof createAuthenticatedCartHandlers>;
}) {
  async function customerAccessToken() {
    return getCustomerAccessToken().catch((): undefined => undefined);
  }

  return {
    post: createShopifyRouteHandler(
      "/api/cart",
      "POST",
      async (context: CartContext) => {
        const token = await customerAccessToken();
        const existingCartId = getCartId(context.request);
        await updateCartCountry(
          context.request,
          context.storefrontClient as Storefront,
          undefined,
          token,
        );
        const result = await cartServerHandlers.post(context);
        const createdCartId =
          !existingCartId && result.type === "json"
            ? (result.data as { cart?: { id?: string } } | undefined)?.cart?.id
            : undefined;
        if (token && createdCartId) {
          await updateCartCountry(
            context.request,
            context.storefrontClient as Storefront,
            undefined,
            token,
            createdCartId,
          );
        }
        return result;
      },
    ),
    buyerIdentity: createShopifyRouteHandler(
      CART_BUYER_IDENTITY_PATH,
      "POST",
      async ({ request, ...context }: CartContext) => {
        const { form, json } = await readRequestBody(request);
        const countryCode = String(
          form?.get("countryCode") ?? json?.countryCode ?? "",
        ).toUpperCase() as Storefront["i18n"]["country"];
        const userErrors = await updateCartCountry(
          request,
          context.storefrontClient as Storefront,
          countryCode,
          await customerAccessToken(),
        );
        return form
          ? formRedirect(request, form.get("redirectTo"))
          : { type: "json", data: { userErrors } };
      },
    ),
    codes: createShopifyRouteHandler(
      CART_CODES_PATH,
      "POST",
      async ({ request, ...context }: CartContext) => {
        const storefront = context.storefrontClient as Storefront;
        const { form, json } = await readRequestBody(request);
        const code = String(form?.get("code") ?? json?.code ?? "").trim();
        const allowDiscountCode =
          String(
            form?.get("allowDiscountCode") ?? json?.allowDiscountCode ?? "",
          ) === "true";
        const allowGiftCard =
          String(form?.get("allowGiftCard") ?? json?.allowGiftCard ?? "") ===
          "true";
        const cartId = getCartId(request);

        if (!(cartId && code && (allowDiscountCode || allowGiftCard))) {
          return {
            type: "error",
            status: 400,
            error: {
              code: "invalid_cart_code_request",
              message: "The cart code request is incomplete.",
            },
          };
        }

        await updateCartCountry(
          request,
          storefront,
          undefined,
          await customerAccessToken(),
        );
        const result = await applyCartCode(
          {
            async get() {
              const response = await storefront.graphql(CART_GIFT_CARDS_QUERY, {
                variables: { cartId },
                cache: CACHE_NONE,
              });
              if (response.errors) {
                throw new Error(response.errors[0].message);
              }
              return response.data?.cart ?? null;
            },
            async addGiftCardCodes(giftCardCodes) {
              const response = await storefront.graphql(CART_GIFT_CARDS_ADD, {
                variables: { cartId, giftCardCodes },
              });
              return {
                errors: response.errors,
                cart: response.data?.cartGiftCardCodesAdd?.cart,
                userErrors:
                  response.data?.cartGiftCardCodesAdd?.userErrors ?? [],
                warnings: response.data?.cartGiftCardCodesAdd?.warnings ?? [],
              };
            },
            async updateDiscountCodes(discountCodes) {
              const response = await storefront.graphql(
                CART_DISCOUNT_CODES_UPDATE,
                { variables: { cartId, discountCodes } },
              );
              return {
                errors: response.errors,
                cart: response.data?.cartDiscountCodesUpdate?.cart,
                userErrors:
                  response.data?.cartDiscountCodesUpdate?.userErrors ?? [],
                warnings:
                  response.data?.cartDiscountCodesUpdate?.warnings ?? [],
              };
            },
          },
          code,
          { allowDiscountCode, allowGiftCard },
        );

        return form
          ? formRedirect(request, form.get("redirectTo"))
          : { type: "json", data: result };
      },
    ),
    giftCards: createShopifyRouteHandler(
      CART_GIFT_CARDS_PATH,
      "POST",
      async ({ request, ...context }: CartContext) => {
        const storefront = context.storefrontClient as Storefront;
        const { form, json } = await readRequestBody(request);
        const intent = String(form?.get("intent") ?? json?.intent ?? "");
        const values = (key: string) =>
          (form
            ? form.getAll(key).map(String)
            : ((json?.[key] as string[] | undefined) ?? [])
          )
            .map((value) => value.trim())
            .filter(Boolean);
        const cartId = getCartId(request);
        if (!cartId) {
          return {
            type: "error",
            status: 400,
            error: {
              code: "missing_cart",
              message: "The request has no cart.",
            },
          };
        }

        await updateCartCountry(
          request,
          storefront,
          undefined,
          await customerAccessToken(),
        );
        let userErrors: CartUserError[] = [];
        if (intent === "add") {
          const giftCardCodes = values("giftCardCodes");
          const before = await storefront.graphql(CART_GIFT_CARDS_QUERY, {
            variables: { cartId },
            cache: CACHE_NONE,
          });
          const result = await storefront.graphql(CART_GIFT_CARDS_ADD, {
            variables: { cartId, giftCardCodes },
          });
          if (before.errors || result.errors) {
            throw new Error((before.errors ?? result.errors)?.[0].message);
          }
          const payload = result.data?.cartGiftCardCodesAdd;
          userErrors = (payload?.userErrors ?? []) as CartUserError[];
          const appliedBefore = before.data?.cart?.appliedGiftCards.length ?? 0;
          const appliedAfter = payload?.cart?.appliedGiftCards.length ?? 0;
          if (
            giftCardCodes.length > 0 &&
            userErrors.length === 0 &&
            appliedAfter <= appliedBefore
          ) {
            userErrors = [
              {
                code: "GIFT_CARD_NOT_APPLIED",
                field: ["giftCardCodes"],
                message: "This gift card code could not be applied.",
              },
            ];
          }
        } else if (intent === "remove") {
          const result = await storefront.graphql(CART_GIFT_CARDS_REMOVE, {
            variables: {
              cartId,
              appliedGiftCardIds: values("appliedGiftCardIds"),
            },
          });
          if (result.errors) {
            throw new Error(result.errors[0].message);
          }
          userErrors = (result.data?.cartGiftCardCodesRemove?.userErrors ??
            []) as CartUserError[];
        } else {
          return {
            type: "error",
            status: 400,
            error: {
              code: "invalid_cart_request",
              message: "intent must be add or remove.",
            },
          };
        }

        return form
          ? formRedirect(request, form.get("redirectTo"))
          : { type: "json", data: { userErrors } };
      },
    ),
  };
}
