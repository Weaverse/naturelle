export const ADDRESS_ERROR_CODES = {
  invalidCountryCode: "INVALID_COUNTRY_CODE",
} as const;

export type AddressErrorCode =
  (typeof ADDRESS_ERROR_CODES)[keyof typeof ADDRESS_ERROR_CODES];

export function isAddressErrorCode(value: string): value is AddressErrorCode {
  return Object.values(ADDRESS_ERROR_CODES).some((code) => code === value);
}
