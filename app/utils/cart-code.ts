export const CART_CODE_APPLY_ACTION = "CartCodeApply";
export const CART_CODES_PATH = "/api/cart/codes";
export const CART_GIFT_CARDS_PATH = "/api/cart/gift-cards";
export const CART_BUYER_IDENTITY_PATH = "/api/cart/buyer-identity";

export function getLocalizedCartPath(pathPrefix: string, path: string) {
  return `${pathPrefix}${path}`;
}

export function normalizeDiscountCode(code: string) {
  return code.trim().toUpperCase();
}

export function normalizeGiftCardCode(code: string) {
  return code.replace(/\s/g, "").toUpperCase();
}

export function mergeCartCodes(existingCodes: string[], code: string) {
  const normalizedCode = code.toLowerCase();
  return existingCodes.some(
    (existingCode) => existingCode.toLowerCase() === normalizedCode,
  )
    ? existingCodes
    : [...existingCodes, code];
}
