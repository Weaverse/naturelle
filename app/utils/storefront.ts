import type { GraphQLFormattedError } from "@shopify/hydrogen";

/**
 * Restores classic `storefront.query()` error semantics around Hydrogen
 * 2026.10's `{data, errors}` GraphQL result.
 */
export function unwrapStorefront<T>(result: {
  data: T | null;
  errors?: GraphQLFormattedError[];
}): T {
  if (result.errors?.length || !result.data) {
    const messages = result.errors?.map(({ message }) => message) ?? [
      "No data returned",
    ];
    throw new Error(`[storefront.graphql] ${messages.join("\n")}`);
  }
  return result.data;
}
