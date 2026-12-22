import assert from "node:assert/strict";
import test from "node:test";
import {
  ADDRESS_ERROR_CODES,
  getAddressActionError,
  scopeAddressActionError,
} from "../app/utils/address-errors.ts";

test("keeps a failed new-address validation error out of another dialog", () => {
  const error = scopeAddressActionError(
    new Error(ADDRESS_ERROR_CODES.invalidCountryCode),
    "NEW_ADDRESS_ID",
  );

  assert.equal(
    getAddressActionError(error, "NEW_ADDRESS_ID"),
    ADDRESS_ERROR_CODES.invalidCountryCode,
  );
  assert.equal(getAddressActionError(error, "existing-address-id"), null);
});
