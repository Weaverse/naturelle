/**
 * Local port of Hydrogen's classic Pagination component. Hydrogen 2026.10 no
 * longer exports it, while Naturelle still needs cumulative cursor pagination.
 */
import { flattenConnection } from "@shopify/hydrogen";
import {
  createElement,
  type FC,
  type Ref,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Link,
  type LinkProps,
  useLocation,
  useNavigate,
  useNavigation,
} from "react-router";

declare global {
  interface Window {
    __hydrogenHydrated?: boolean;
  }
}

type PageInfo = {
  startCursor?: string | null;
  endCursor?: string | null;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

type Connection<Node> =
  | { nodes: Node[]; pageInfo: PageInfo }
  | { edges: { node: Node }[]; pageInfo: PageInfo };

type PaginationState<Node> = {
  pagination?: Record<string, { nodes: Node[]; pageInfo?: PageInfo | null }>;
};

type PaginationLinkProps = Omit<LinkProps, "to"> & {
  ref?: Ref<HTMLAnchorElement>;
};

type PaginationInfo<Node> = {
  nodes: Node[];
  NextLink: FC<PaginationLinkProps>;
  PreviousLink: FC<PaginationLinkProps>;
  previousPageUrl: string;
  nextPageUrl: string;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  isLoading: boolean;
  state: {
    nodes: Node[];
    pageInfo: {
      endCursor: string | null | undefined;
      startCursor: string | null | undefined;
      hasPreviousPage: boolean;
    };
  };
};

type PaginationProps<Node> = {
  connection: Connection<Node>;
  children: FC<PaginationInfo<Node>>;
  namespace?: string;
};

export function Pagination<Node>({
  connection,
  children,
  namespace = "",
}: PaginationProps<Node>): ReturnType<FC> {
  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation();
  const location = useLocation();

  useEffect(() => {
    if (navigation.state === "idle") {
      setIsLoading(false);
    }
  }, [navigation.state]);

  const pagination = usePagination(connection, namespace);
  const state = useMemo(
    () => ({
      ...location.state,
      pagination: {
        ...location.state?.pagination,
        [namespace]: {
          pageInfo: {
            endCursor: pagination.endCursor,
            hasNextPage: pagination.hasNextPage,
            hasPreviousPage: pagination.hasPreviousPage,
            startCursor: pagination.startCursor,
          },
          nodes: pagination.nodes,
        },
      },
    }),
    [location.state, namespace, pagination],
  );

  const NextLink = useMemo(
    () =>
      function PaginationNextLink(props: PaginationLinkProps) {
        return pagination.hasNextPage
          ? createElement(Link, {
              preventScrollReset: true,
              ...props,
              to: pagination.nextPageUrl,
              state,
              replace: true,
              onClick: () => setIsLoading(true),
            })
          : null;
      },
    [pagination.hasNextPage, pagination.nextPageUrl, state],
  );

  const PreviousLink = useMemo(
    () =>
      function PaginationPreviousLink(props: PaginationLinkProps) {
        return pagination.hasPreviousPage
          ? createElement(Link, {
              preventScrollReset: true,
              ...props,
              to: pagination.previousPageUrl,
              state,
              replace: true,
              onClick: () => setIsLoading(true),
            })
          : null;
      },
    [pagination.hasPreviousPage, pagination.previousPageUrl, state],
  );

  return children({ ...pagination, isLoading, NextLink, PreviousLink, state });
}

function getParamsWithoutPagination(
  paramsString?: string,
  state?: PaginationState<unknown>,
) {
  const params = new URLSearchParams(paramsString);
  for (const namespace of Object.keys(state?.pagination || {})) {
    const prefix = namespace ? `${namespace}_` : "";
    params.delete(`${prefix}after`);
    params.delete(`${prefix}before`);
  }
  return params.toString();
}

function requirePageInfo(value: unknown, property: string): asserts value {
  if (typeof value === "undefined") {
    throw new Error(`Pagination requires \`${property}\` in the query`);
  }
}

function usePagination<Node>(connection: Connection<Node>, namespace: string) {
  requirePageInfo(connection.pageInfo, "pageInfo");
  requirePageInfo(connection.pageInfo.startCursor, "pageInfo.startCursor");
  requirePageInfo(connection.pageInfo.endCursor, "pageInfo.endCursor");
  requirePageInfo(connection.pageInfo.hasNextPage, "pageInfo.hasNextPage");
  requirePageInfo(
    connection.pageInfo.hasPreviousPage,
    "pageInfo.hasPreviousPage",
  );

  const navigation = useNavigation();
  const navigate = useNavigate();
  const { state, search, pathname } = useLocation() as {
    state?: PaginationState<Node>;
    search: string;
    pathname: string;
  };
  const afterParam = namespace ? `${namespace}_after` : "after";
  const beforeParam = namespace ? `${namespace}_before` : "before";
  const isPrevious = new URLSearchParams(search).has(beforeParam);
  const storedPage = state?.pagination?.[namespace];

  const nodes = useMemo(() => {
    const pageNodes = flattenConnection(connection) as Node[];
    if (!globalThis.window?.__hydrogenHydrated || !storedPage?.nodes) {
      return pageNodes;
    }
    return isPrevious
      ? [...pageNodes, ...storedPage.nodes]
      : [...storedPage.nodes, ...pageNodes];
  }, [connection, isPrevious, storedPage]);

  const currentPageInfo = useMemo(() => {
    const hydrated = globalThis.window?.__hydrogenHydrated;
    const storedInfo = storedPage?.pageInfo;
    let startCursor =
      !hydrated || storedInfo?.startCursor === undefined
        ? connection.pageInfo.startCursor
        : storedInfo.startCursor;
    let endCursor =
      !hydrated || storedInfo?.endCursor === undefined
        ? connection.pageInfo.endCursor
        : storedInfo.endCursor;
    let hasPreviousPage =
      !hydrated || storedInfo?.hasPreviousPage === undefined
        ? connection.pageInfo.hasPreviousPage
        : storedInfo.hasPreviousPage;
    let hasNextPage =
      !hydrated || storedInfo?.hasNextPage === undefined
        ? connection.pageInfo.hasNextPage
        : storedInfo.hasNextPage;

    if (storedPage?.nodes) {
      if (isPrevious) {
        startCursor = connection.pageInfo.startCursor;
        hasPreviousPage = connection.pageInfo.hasPreviousPage;
      } else {
        endCursor = connection.pageInfo.endCursor;
        hasNextPage = connection.pageInfo.hasNextPage;
      }
    }

    return { startCursor, endCursor, hasPreviousPage, hasNextPage };
  }, [connection.pageInfo, isPrevious, storedPage]);

  const urlRef = useRef({
    params: getParamsWithoutPagination(search, state),
    pathname,
  });

  useEffect(() => {
    window.__hydrogenHydrated = true;
  }, []);

  useEffect(() => {
    const params = getParamsWithoutPagination(search, state);
    const pathChanged = pathname !== urlRef.current.pathname;
    const paramsChanged = params !== urlRef.current.params;
    if (
      (pathChanged || paramsChanged) &&
      !(navigation.state === "idle" && !navigation.location)
    ) {
      urlRef.current = { pathname, params };
      navigate(`${pathname}?${params}`, {
        replace: true,
        preventScrollReset: true,
        state: { pagination: undefined },
      });
    }
  }, [navigate, navigation, pathname, search, state]);

  const previousPageUrl = useMemo(() => {
    const params = new URLSearchParams(search);
    params.delete(afterParam);
    if (currentPageInfo.startCursor) {
      params.set(beforeParam, currentPageInfo.startCursor);
    }
    return `?${params.toString()}`;
  }, [afterParam, beforeParam, currentPageInfo.startCursor, search]);

  const nextPageUrl = useMemo(() => {
    const params = new URLSearchParams(search);
    params.delete(beforeParam);
    if (currentPageInfo.endCursor) {
      params.set(afterParam, currentPageInfo.endCursor);
    }
    return `?${params.toString()}`;
  }, [afterParam, beforeParam, currentPageInfo.endCursor, search]);

  return { ...currentPageInfo, previousPageUrl, nextPageUrl, nodes };
}
