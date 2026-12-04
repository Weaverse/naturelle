import assert from "node:assert/strict";
import test from "node:test";
import {
  completeAddToCartAttempt,
  resolveAddToCartResult,
} from "../app/utils/add-to-cart-error.ts";

test("rejects add-to-cart success when Shopify returns a user error", () => {
  assert.deepEqual(
    resolveAddToCartResult(
      [{ message: "This item is no longer available." }],
      [],
    ),
    { ok: false, message: "This item is no longer available." },
  );
});

test("shows a failed add-to-cart network request", () => {
  assert.deepEqual(
    resolveAddToCartResult(
      [],
      [
        {
          message: "Something went wrong updating your cart. Please try again.",
        },
      ],
    ),
    {
      ok: false,
      message: "Something went wrong updating your cart. Please try again.",
    },
  );
});

test("does not call the success callback when an add is rejected", () => {
  let message: string | null = null;
  let added = false;

  completeAddToCartAttempt([{ message: "This item is sold out." }], [], {
    onMessage: (value) => {
      message = value;
    },
    onSuccess: () => {
      added = true;
    },
  });

  assert.equal(message, "This item is sold out.");
  assert.equal(added, false);
});

test("calls the success callback when the add has no errors", () => {
  let added = false;

  completeAddToCartAttempt([], [], {
    onMessage: (message) => assert.equal(message, null),
    onSuccess: () => {
      added = true;
    },
  });

  assert.equal(added, true);
});
