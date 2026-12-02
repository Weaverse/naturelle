import { handleShopifyRedirects, handleShopifyRoutes } from "@shopify/hydrogen";
import { createRequestHandler, RouterContextProvider } from "react-router";
import * as serverBuild from "virtual:react-router/server-build";
import { cartHandlers, createNaturelleCartHandlers } from "~/.server/cart";
import { createAppContext } from "~/.server/context";
import { getCustomerAccountHandlers } from "~/.server/customer-account";
import { getCanonicalLocaleRedirect } from "~/utils/locale";
import { routeTemplates } from "~/utils/route-templates";

const handleRequest = createRequestHandler(serverBuild, process.env.NODE_ENV);

/**
 * Export a fetch handler in module format.
 */
export default {
  async fetch(
    rawRequest: Request,
    env: Env,
    executionContext: ExecutionContext,
  ): Promise<Response> {
    try {
      const request = toPublicRequest(rawRequest);
      const appContext = await createAppContext(request, env, executionContext);
      const { storefront } = appContext;
      const requestContext = storefront.requestContext;

      const customCartHandlers = createNaturelleCartHandlers({
        getCustomerAccessToken: appContext.customerAccount.getAccessToken,
      });
      const customerAccountHandlers = getCustomerAccountHandlers(env);
      const shopifyRoute = handleShopifyRoutes({
        request,
        requestContext,
        sessionManager: appContext.session,
        storefrontClient: storefront,
        routeTemplates,
        handlers: [
          customCartHandlers,
          cartHandlers,
          ...(customerAccountHandlers ? [customerAccountHandlers] : []),
        ],
      });
      if (shopifyRoute) {
        const response = await shopifyRoute;
        await commitSession(response, appContext);
        return response;
      }

      const localeRedirect = getCanonicalLocaleRedirect(
        request,
        appContext.localization,
      );
      if (localeRedirect) {
        const response = new Response(null, {
          status: 302,
          headers: {
            Location: new URL(localeRedirect, request.url).toString(),
          },
        });
        return finalizeResponse(response, appContext);
      }

      const routerContext = Object.assign(
        new RouterContextProvider(),
        appContext,
      );
      const response = await handleRequest(request, routerContext);

      if (response.status === 404) {
        const redirect = await handleShopifyRedirects({
          request,
          storefrontClient: storefront,
          routeTemplates,
        });
        if (redirect) {
          return redirect;
        }
      }

      return finalizeResponse(response, appContext);
    } catch (error) {
      console.error(error);
      return new Response("An unexpected error occurred", { status: 500 });
    }
  },
};

async function finalizeResponse(
  response: Response,
  appContext: Awaited<ReturnType<typeof createAppContext>>,
) {
  const mutableResponse = new Response(response.body, response);
  await commitSession(mutableResponse, appContext);
  appContext.storefront.requestContext.applyResponseHeaders(
    mutableResponse.headers,
  );
  return mutableResponse;
}

function toPublicRequest(request: Request): Request {
  const url = new URL(request.url);
  if (
    url.protocol !== "http:" ||
    request.headers.get("x-forwarded-proto") !== "https"
  ) {
    return request;
  }
  url.protocol = "https:";
  return new Request(url, request);
}

async function commitSession(
  response: Response,
  appContext: Awaited<ReturnType<typeof createAppContext>>,
) {
  const sessionHeaders = new Headers(
    (await appContext.session.commit()) ?? undefined,
  );
  for (const [name, value] of sessionHeaders) {
    response.headers.append(name, value);
  }
}
