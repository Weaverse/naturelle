import assert from "node:assert/strict";
import test from "node:test";
import { handleUcpProfileRequest } from "../app/.server/ucp-profile.ts";

const profile = { ucp: { version: "2026-08-25" } };

test("proxies the Shopify UCP profile with Worker-safe headers", async () => {
  let upstreamUrl = "";
  let upstreamInit: RequestInit | undefined;
  const response = await handleUcpProfileRequest(
    new Request("https://store.example/.well-known/ucp?ignored=true", {
      headers: {
        Cookie: "private=value",
        "If-None-Match": 'W/"profile"',
      },
    }),
    "https://shop.myshopify.com",
    async (input, init) => {
      upstreamUrl = input.toString();
      upstreamInit = init;
      return new Response(JSON.stringify(profile), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          ETag: 'W/"profile"',
          "Last-Modified": "Thu, 03 Dec 2026 00:00:00 GMT",
          "Set-Cookie": "secret=value",
        },
      });
    },
  );

  assert.ok(response);
  assert.equal(upstreamUrl, "https://shop.myshopify.com/.well-known/ucp");
  assert.equal(upstreamInit?.method, "GET");
  assert.equal(upstreamInit?.redirect, "manual");
  const requestHeaders = new Headers(upstreamInit?.headers);
  assert.equal(requestHeaders.get("accept"), "application/json");
  assert.equal(requestHeaders.get("user-agent"), "Shopify Hydrogen");
  assert.equal(requestHeaders.get("if-none-match"), 'W/"profile"');
  assert.equal(requestHeaders.get("cookie"), null);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), profile);
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
  assert.match(response.headers.get("cache-control") ?? "", /max-age=60/);
  assert.equal(response.headers.get("etag"), 'W/"profile"');
  assert.equal(response.headers.get("set-cookie"), null);
});

test("preserves conditional 304 UCP responses", async () => {
  const response = await handleUcpProfileRequest(
    new Request("https://store.example/.well-known/ucp"),
    "https://shop.myshopify.com",
    async () =>
      new Response(null, {
        status: 304,
        headers: { ETag: 'W/"profile"' },
      }),
  );

  assert.ok(response);
  assert.equal(response.status, 304);
  assert.equal(response.headers.get("etag"), 'W/"profile"');
  assert.match(response.headers.get("cache-control") ?? "", /max-age=60/);
});

test("replaces challenged UCP responses with a stable JSON error", async () => {
  const originalConsoleError = console.error;
  const errors: unknown[][] = [];
  console.error = (...args: unknown[]) => errors.push(args);

  let response: Response | null;
  try {
    response = await handleUcpProfileRequest(
      new Request("https://store.example/.well-known/ucp"),
      "https://shop.myshopify.com",
      async () =>
        new Response("Cloudflare challenge", {
          status: 403,
          headers: {
            "CF-Mitigated": "challenge",
            "CF-Ray": "test-ray",
            "Content-Type": "text/html",
          },
        }),
    );
  } finally {
    console.error = originalConsoleError;
  }

  assert.ok(response);
  assert.equal(response.status, 403);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {
    error: "Shopify UCP profile unavailable",
  });
  assert.deepEqual(errors, [
    [
      "Invalid Shopify UCP profile response",
      {
        status: 403,
        contentType: "text/html",
        cfMitigated: "challenge",
        cfRay: "test-ray",
      },
    ],
  ]);
});

test("only owns GET and HEAD requests for the exact UCP path", async () => {
  const unexpectedFetch = async () => {
    throw new Error("fetch should not run");
  };

  assert.equal(
    await handleUcpProfileRequest(
      new Request("https://store.example/.well-known/ucp/extra"),
      "https://shop.myshopify.com",
      unexpectedFetch,
    ),
    null,
  );
  assert.equal(
    await handleUcpProfileRequest(
      new Request("https://store.example/.well-known/ucp", {
        method: "POST",
      }),
      "https://shop.myshopify.com",
      unexpectedFetch,
    ),
    null,
  );
});
