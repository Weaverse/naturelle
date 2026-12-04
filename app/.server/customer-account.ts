import {
  type AnyCustomerAccountDocument,
  type CustomerAccountClient,
  type CustomerAccountGqlRestParam,
  type CustomerSession,
  createCustomerAccountClient,
  createCustomerAccountServerHandlers,
  createCustomerSession,
} from "@shopify/hydrogen/customer-account";
import { redirectDocument } from "react-router";
import { cartHandlers, createAuthenticatedCartHandlers } from "~/.server/cart";
import type { AppSession } from "~/.server/session";
import type { Storefront } from "~/.server/storefront";
import type { StoreLocalization } from "~/types/type-locale";
import {
  prefixPathWithLocale,
  routeLanguageCode,
  stripLocalePrefix,
} from "~/utils/locale";

const CUSTOMER_ACCOUNT_HANDLER_PATH =
  /^\/account\/(login|authorize|refresh|logout)$/;

type CustomerAccountEnv = {
  SHOP_ID: string;
  PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID: string;
};

let cached:
  | {
      key: string;
      session: CustomerSession;
      cartHandlers: ReturnType<typeof createAuthenticatedCartHandlers>;
      handlers: ReturnType<typeof createCustomerAccountServerHandlers>;
    }
  | undefined;

function getCustomerSession(env: CustomerAccountEnv) {
  if (!hasCustomerAccounts(env)) {
    return undefined;
  }
  const key = `${env.SHOP_ID}:${env.PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID}`;
  if (cached?.key !== key) {
    const session = createCustomerSession({
      shopId: env.SHOP_ID,
      customerAccountApiClientId: env.PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID,
    });
    const authenticatedCartHandlers = createAuthenticatedCartHandlers(session);
    cached = {
      key,
      session,
      cartHandlers: authenticatedCartHandlers,
      handlers: createCustomerAccountServerHandlers({
        customerSession: session,
        cartServerHandlers: authenticatedCartHandlers,
        defaultPostLoginRedirectPathname: "/account",
      }),
    };
  }
  return cached;
}

export function hasCustomerAccounts(env: CustomerAccountEnv) {
  return Boolean(
    /^\d+$/.test(env.SHOP_ID || "") &&
    env.PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID?.trim(),
  );
}

export function getCustomerAccountHandlers(env: CustomerAccountEnv) {
  return getCustomerSession(env)?.handlers;
}

export function getCartHandlers(env: CustomerAccountEnv) {
  return getCustomerSession(env)?.cartHandlers ?? cartHandlers;
}

type GraphqlOptions<Doc extends AnyCustomerAccountDocument> = Omit<
  CustomerAccountGqlRestParam<Doc>[0],
  "accessToken"
>;
type GraphqlRestParam<Doc extends AnyCustomerAccountDocument> =
  object extends GraphqlOptions<Doc>
    ? [options?: GraphqlOptions<Doc>]
    : [options: GraphqlOptions<Doc>];

export function createCustomerAccount({
  env,
  request,
  session,
  storefront,
  localization,
}: {
  env: CustomerAccountEnv;
  request: Request;
  session: AppSession;
  storefront: Storefront;
  localization: StoreLocalization;
}) {
  const requestContext = storefront.requestContext;
  const customerSession = getCustomerSession(env)?.session;
  let client: CustomerAccountClient | undefined;

  async function getAccessToken() {
    return customerSession?.getOrRefreshAccessToken(session, requestContext);
  }

  function loginRedirect() {
    const requestPath = new URL(request.url).pathname
      .replace(/\.data$/, "")
      .replace(/\/_root$/, "/")
      .replace(/(.+)\/$/, "$1");
    const accountPath = prefixPathWithLocale(
      "/account",
      localization.selectedLocale,
    );
    const returnTo = CUSTOMER_ACCOUNT_HANDLER_PATH.test(
      stripLocalePrefix(requestPath),
    )
      ? accountPath
      : requestPath;
    const search = new URLSearchParams({
      return_to: returnTo,
      locale: routeLanguageCode(localization.selectedLocale.language),
    });
    return redirectDocument(`/account/login?${search}`);
  }

  async function requireAccessToken() {
    const accessToken = await getAccessToken();
    if (!accessToken) {
      throw loginRedirect();
    }
    return accessToken;
  }

  return {
    async isLoggedIn() {
      return customerSession
        ? customerSession.isLoggedIn(session, requestContext)
        : false;
    },
    getAccessToken,
    async handleAuthStatus() {
      await requireAccessToken();
    },
    async graphql<const Doc extends AnyCustomerAccountDocument>(
      document: Doc,
      ...[options]: GraphqlRestParam<Doc>
    ) {
      const accessToken = await requireAccessToken();
      client ??= createCustomerAccountClient({
        shopId: env.SHOP_ID,
        requestContext,
      });
      const rest = [
        { ...options, accessToken },
      ] as CustomerAccountGqlRestParam<Doc>;
      return client.graphql(document, ...rest);
    },
  };
}

export type CustomerAccount = ReturnType<typeof createCustomerAccount>;
