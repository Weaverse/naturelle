export function getPaginationVariables(
  request: Request,
  options: { pageBy: number; namespace?: string } = { pageBy: 20 },
):
  | { last: number; startCursor: string | null }
  | { first: number; endCursor: string | null } {
  if (typeof request?.url === "undefined") {
    throw new Error("The request object does not contain a URL");
  }

  const { pageBy, namespace = "" } = options;
  const searchParams = new URLSearchParams(new URL(request.url).search);
  const prefix = namespace ? `${namespace}_` : "";
  const before = searchParams.get(`${prefix}before`);

  if (before) {
    return { last: pageBy, startCursor: before };
  }

  return {
    first: pageBy,
    endCursor: searchParams.get(`${prefix}after`),
  };
}
