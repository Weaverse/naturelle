import { type LoaderFunctionArgs, redirect } from "react-router";
import { ensureSupportedLocale, prefixPathWithLocale } from "~/utils/locale";

// fallback wild card for all unauthenticated routes in account section
export async function loader({ request, context }: LoaderFunctionArgs) {
  ensureSupportedLocale(request, context);
  await context.customerAccount.handleAuthStatus();

  return redirect(
    prefixPathWithLocale("/account", context.localization.selectedLocale),
  );
}
