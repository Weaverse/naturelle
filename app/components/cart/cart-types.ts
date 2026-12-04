import type { CartData, CartLineData } from "./cart-store";

export type CartLayout = "page" | "aside";

export type CartLine = CartLineData;

export type CartWithOptimistic = CartData;

export type CartMutationResponse = {
  cart?: CartData | null;
  errors?: { message?: string }[];
  userErrors?: {
    code?: string | null;
    field?: string[] | null;
    message?: string;
  }[];
  warnings?: { code?: string; message?: string; target?: string }[];
};
