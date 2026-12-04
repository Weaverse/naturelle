const UCP_PATH = "/.well-known/ucp";
const UCP_CACHE_CONTROL =
  "public, max-age=60, s-maxage=60, stale-while-revalidate=300, stale-if-error=300";
const UCP_NO_CACHE_CONTROL = "no-store";
const UCP_USER_AGENT = "Shopify Hydrogen";
const UCP_TIMEOUT_MS = 5000;

type Fetcher = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

/**
 * Proxies Shopify's managed UCP profile with an explicit user agent.
 *
 * Shopify's edge challenges anonymous Worker subrequests that omit User-Agent,
 * while Hydrogen 2026.10.4's built-in UCP interceptor currently sends none.
 */
export async function handleUcpProfileRequest(
  request: Request,
  storeUrl: string,
  fetcher: Fetcher = fetch,
): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== UCP_PATH) {
    return null;
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return null;
  }
  if (url.searchParams.has("callback")) {
    return jsonResponse(
      { error: "JSONP requests are not supported" },
      400,
      request.method,
    );
  }

  const headers = new Headers({
    Accept: "application/json",
    "User-Agent": UCP_USER_AGENT,
  });
  copyHeader(request.headers, headers, "if-none-match");
  copyHeader(request.headers, headers, "if-modified-since");

  let upstream: Response;
  try {
    upstream = await fetcher(new URL(UCP_PATH, storeUrl), {
      method: request.method,
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(UCP_TIMEOUT_MS),
    });
  } catch (error) {
    const status =
      error instanceof DOMException && error.name === "TimeoutError"
        ? 504
        : 502;
    return jsonResponse(
      { error: "Unable to fetch the Shopify UCP profile" },
      status,
      request.method,
    );
  }

  if (upstream.status === 404) {
    upstream.body?.cancel().catch(() => {});
    return jsonResponse(
      { error: "Shopify UCP profile not found" },
      404,
      request.method,
    );
  }

  const contentType = upstream.headers.get("content-type");
  const mediaType = contentType?.split(";", 1)[0]?.trim().toLowerCase();
  const isRedirect = upstream.status >= 300 && upstream.status < 400;
  const isValidResponse =
    upstream.status === 304 ||
    (!isRedirect && mediaType === "application/json");

  if (!isValidResponse) {
    upstream.body?.cancel().catch(() => {});
    const status = isRedirect || upstream.ok ? 502 : upstream.status;
    if (status === 502 || (!upstream.ok && upstream.status !== 404)) {
      console.error("Invalid Shopify UCP profile response", {
        status: upstream.status,
        contentType,
        cfMitigated: upstream.headers.get("cf-mitigated"),
        cfRay: upstream.headers.get("cf-ray"),
      });
    }
    return jsonResponse(
      { error: "Shopify UCP profile unavailable" },
      status,
      request.method,
    );
  }

  const responseHeaders = new Headers();
  copyHeader(upstream.headers, responseHeaders, "content-type");
  copyHeader(upstream.headers, responseHeaders, "etag");
  copyHeader(upstream.headers, responseHeaders, "last-modified");
  responseHeaders.set("access-control-allow-origin", "*");
  responseHeaders.set(
    "cache-control",
    upstream.ok || upstream.status === 304
      ? UCP_CACHE_CONTROL
      : UCP_NO_CACHE_CONTROL,
  );

  return new Response(request.method === "HEAD" ? null : upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

function copyHeader(source: Headers, target: Headers, name: string) {
  const value = source.get(name);
  if (value !== null) {
    target.set(name, value);
  }
}

function jsonResponse(body: { error: string }, status: number, method: string) {
  return new Response(method === "HEAD" ? null : JSON.stringify(body), {
    status,
    headers: {
      "access-control-allow-origin": "*",
      "cache-control": UCP_NO_CACHE_CONTROL,
      "content-type": "application/json",
    },
  });
}
