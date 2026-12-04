type AddToCartError = { message: string };

export type AddToCartResult =
  | { ok: true; message: null }
  | { ok: false; message: string };

export function resolveAddToCartResult(
  userErrors: readonly AddToCartError[],
  networkErrors: readonly AddToCartError[],
): AddToCartResult {
  const message = [...userErrors, ...networkErrors].find((error) =>
    error.message.trim(),
  )?.message;

  return message ? { ok: false, message } : { ok: true, message: null };
}

export function completeAddToCartAttempt(
  userErrors: readonly AddToCartError[],
  networkErrors: readonly AddToCartError[],
  callbacks: {
    onMessage: (message: string | null) => void;
    onSuccess?: () => void;
  },
) {
  const result = resolveAddToCartResult(userErrors, networkErrors);
  callbacks.onMessage(result.message);
  if (result.ok) {
    callbacks.onSuccess?.();
  }
  return result;
}
