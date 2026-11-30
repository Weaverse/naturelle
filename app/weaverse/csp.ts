import type { ContentSecurityPolicyDirectives } from "@shopify/hydrogen";

export function getWeaverseCsp(request: Request, env: Env) {
  const url = new URL(request.url);
  // Get weaverse host from query params
  const weaverseHost =
    url.searchParams.get("weaverseHost") || env.WEAVERSE_HOST;
  const isDesignMode = url.searchParams.get("weaverseHost");
  const weaverseHosts = ["*.weaverse.io", "*.shopify.com", "*.myshopify.com"];
  if (weaverseHost) {
    weaverseHosts.push(weaverseHost);
  }
  const sharedSources = [
    "data:",
    "https://cdn.shopify.com",
    "https://shopify.com",
    "https://*.youtube.com",
    "https://*.youtu.be",
    "https://*.vimeo.com",
    "https://*.cdninstagram.com",
    "https://*.googletagmanager.com",
    "https://*.google-analytics.com",
    ...weaverseHosts,
  ];
  const updatedCsp: ContentSecurityPolicyDirectives = {
    defaultSrc: [...sharedSources],
    styleSrc: weaverseHosts,
    imgSrc: sharedSources,
    fontSrc: weaverseHosts,
    mediaSrc: sharedSources,
    connectSrc: [
      "https://*.instagram.com",
      "https://*.google-analytics.com",
      "https://*.analytics.google.com",
      "https://*.googletagmanager.com",
      "https://*.shopifysvc.com",
      "https://vimeo.com",
      ...weaverseHosts,
    ],
    scriptSrc: [
      "https://cdn.shopify.com",
      "https://www.googletagmanager.com",
      "https://www.youtube.com",
      ...weaverseHosts,
    ],
    frameSrc: [
      "'self'",
      "https://maps.google.com",
      "https://www.google.com",
      "https://player.vimeo.com",
      "https://www.youtube.com",
      "https://www.youtube-nocookie.com",
      ...weaverseHosts,
    ],
  };

  if (isDesignMode) {
    updatedCsp.frameAncestors = ["*"];
  }
  return updatedCsp;
}
