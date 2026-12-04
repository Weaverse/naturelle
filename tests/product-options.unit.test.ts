import assert from "node:assert/strict";
import test from "node:test";
import { decodeEncodedVariant } from "../app/utils/product-options.ts";

test("preserves parent option indexes for a final nested value", () => {
  assert.deepEqual(decodeEncodedVariant("v1_0:1"), [[0, 1]]);
});

test("decodes final nested ranges without dropping their parent indexes", () => {
  assert.deepEqual(decodeEncodedVariant("v1_2:1-3"), [
    [2, 1],
    [2, 2],
    [2, 3],
  ]);
});
