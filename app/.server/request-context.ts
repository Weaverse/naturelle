type ResponseRequestContext = {
  applyResponseHeaders(headers: Headers): void;
};

type StorefrontWithRequestContext = {
  requestContext: ResponseRequestContext;
};

export function getResponseRequestContexts(
  bootstrapStorefront: StorefrontWithRequestContext,
  storefront: StorefrontWithRequestContext,
) {
  return storefront === bootstrapStorefront
    ? [storefront.requestContext]
    : [bootstrapStorefront.requestContext, storefront.requestContext];
}

export function applyResponseRequestContextHeaders(
  headers: Headers,
  requestContexts: readonly ResponseRequestContext[],
) {
  for (const requestContext of requestContexts) {
    requestContext.applyResponseHeaders(headers);
  }
}
