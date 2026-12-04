import { Outlet, type LoaderFunctionArgs } from "react-router";
import { ensureSupportedLocale } from "~/utils/locale";

/**
 * Guard the optional locale tree below the root route so unsupported market
 * prefixes render through the root ErrorBoundary with the normal theme data.
 */
export function loader({ request, context }: LoaderFunctionArgs): null {
  ensureSupportedLocale(request, context);
  return null;
}

export default function LocaleLayout() {
  return <Outlet />;
}
