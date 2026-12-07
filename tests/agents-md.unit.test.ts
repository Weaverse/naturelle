import assert from "node:assert/strict";
import test from "node:test";
import { loader } from "../app/routes/agents-md.ts";

test("serves the agent manifest with discovery and policy links", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(null, {
      status: 404,
      headers: { "Content-Type": "text/plain" },
    });

  try {
    const response = await loader({
      request: new Request("https://store.example/llms.txt"),
      context: {
        storefront: {
          storeUrl: "https://store.myshopify.com",
          graphql: async () => ({
            data: {
              shop: {
                name: "Naturelle",
                description: "Natural beauty and wellness products.",
                privacyPolicy: {
                  title: "Privacy policy",
                  handle: "privacy-policy",
                },
                termsOfService: {
                  title: "Terms of service",
                  handle: "terms-of-service",
                },
                refundPolicy: {
                  title: "Refund policy",
                  handle: "refund-policy",
                },
              },
            },
          }),
        },
      },
      params: {},
    } as never);

    assert.equal(response.status, 200);
    assert.match(
      response.headers.get("content-type") ?? "",
      /^text\/markdown\b/,
    );

    const body = await response.text();
    assert.match(body, /https:\/\/store\.example\/\.well-known\/ucp/);
    assert.match(body, /https:\/\/store\.example\/sitemap\.xml/);
    assert.match(body, /https:\/\/store\.example\/policies\/privacy-policy/);
    assert.match(body, /https:\/\/store\.example\/policies\/terms-of-service/);
    assert.match(body, /https:\/\/store\.example\/policies\/refund-policy/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
