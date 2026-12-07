import { serveAgentsMd } from "@weaverse/hydrogen/react-router";
import type { LoaderFunctionArgs } from "react-router";

export function loader({ request, context }: LoaderFunctionArgs) {
  return serveAgentsMd({ request, storefront: context.storefront });
}
