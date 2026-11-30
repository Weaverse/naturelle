/** Parses a Shopify global ID while preserving classic Hydrogen's return shape. */
export function parseGid(gid: string | undefined) {
  const fallback = {
    id: "",
    resource: null as string | null,
    resourceId: null as string | null,
    search: "",
    searchParams: new URLSearchParams(),
    hash: "",
  };
  if (typeof gid !== "string") {
    return fallback;
  }
  try {
    const { search, searchParams, pathname, hash } = new URL(gid);
    const parts = pathname.split("/");
    const resourceId = parts.at(-1) || null;
    const resource = parts.at(-2) || null;
    if (!(resource && resourceId)) {
      return fallback;
    }
    return {
      id: `${resourceId}${search}${hash}`,
      resource,
      resourceId,
      search,
      searchParams,
      hash,
    };
  } catch {
    return fallback;
  }
}
