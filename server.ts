import { handleShopifyRedirects, handleShopifyRoutes } from "@shopify/hydrogen";
import { createRequestHandler, RouterContextProvider } from "react-router";
import * as serverBuild from "virtual:react-router/server-build";
import { cartHandlers, createNaturelleCartHandlers } from "~/.server/cart";
import { createAppContext } from "~/.server/context";
import { getCanonicalLocaleRedirect } from "~/utils/locale";
import { routeTemplates } from "~/utils/route-templates";

const handleRequest = createRequestHandler(serverBuild, process.env.NODE_ENV);

/**
 * Export a fetch handler in module format.
 */
export default {
  async fetch(
    request: Request,
    env: Env,
    executionContext: ExecutionContext,
  ): Promise<Response> {
    try {
      const appContext = await createAppContext(request, env, executionContext);
      const { storefront } = appContext;
      const requestContext = storefront.requestContext;

      const customCartHandlers = createNaturelleCartHandlers();
      const shopifyRoute = handleShopifyRoutes({
        request,
        requestContext,
        storefrontClient: storefront,
        routeTemplates,
        handlers: [customCartHandlers, cartHandlers],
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
        const response = Response.redirect(
          new URL(localeRedirect, request.url),
          302,
        );
        await finalizeResponse(response, appContext);
        return response;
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
        if (redirect) return redirect;
      }

      await finalizeResponse(response, appContext);
      return response;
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
  await commitSession(response, appContext);
  appContext.storefront.requestContext.applyResponseHeaders(response.headers);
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
