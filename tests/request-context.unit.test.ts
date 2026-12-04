import assert from "node:assert/strict";
import test from "node:test";
import {
  applyResponseRequestContextHeaders,
  getResponseRequestContexts,
} from "../app/.server/request-context.ts";

function createRequestContext(name: string, calls: string[]) {
  return {
    applyResponseHeaders(headers: Headers) {
      calls.push(name);
      headers.append("x-request-context", name);
    },
  };
}

test("keeps one response context when the bootstrap storefront is selected", () => {
  const calls: string[] = [];
  const storefront = { requestContext: createRequestContext("final", calls) };

  assert.deepEqual(getResponseRequestContexts(storefront, storefront), [
    storefront.requestContext,
  ]);
});

test("keeps bootstrap and selected-market response contexts in order", () => {
  const calls: string[] = [];
  const bootstrap = {
    requestContext: createRequestContext("bootstrap", calls),
  };
  const storefront = { requestContext: createRequestContext("final", calls) };

  const contexts = getResponseRequestContexts(bootstrap, storefront);
  const headers = new Headers();
  applyResponseRequestContextHeaders(headers, contexts);

  assert.deepEqual(contexts, [
    bootstrap.requestContext,
    storefront.requestContext,
  ]);
  assert.deepEqual(calls, ["bootstrap", "final"]);
  assert.equal(headers.get("x-request-context"), "bootstrap, final");
});
