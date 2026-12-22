export const ADDRESS_ERROR_CODES = {
  invalidCountryCode: "INVALID_COUNTRY_CODE",
} as const;

export type AddressErrorCode =
  (typeof ADDRESS_ERROR_CODES)[keyof typeof ADDRESS_ERROR_CODES];

export type AddressActionError = null | string | Record<string, unknown>;

export function scopeAddressActionError(error: unknown, addressId: string) {
  return {
    [addressId]: error instanceof Error ? error.message : error,
  };
}

export function getAddressActionError(
  error: AddressActionError | undefined,
  addressId: string,
) {
  if (!error) {
    return null;
  }
  if (typeof error === "string") {
    return error;
  }

  const addressError = error[addressId];
  return typeof addressError === "string" ? addressError : null;
}

export function isAddressErrorCode(value: string): value is AddressErrorCode {
  return Object.values(ADDRESS_ERROR_CODES).some((code) => code === value);
}
