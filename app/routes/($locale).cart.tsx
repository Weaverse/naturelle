import {
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { useEffect, useRef } from "react";
import {
  data,
  type LoaderFunctionArgs,
  type MetaFunction,
  useFetcher,
  useLoaderData,
} from "react-router";
import { cartHandlers } from "~/.server/cart";
import { Button } from "~/components/button";
import { CartMain } from "~/components/cart/cart";
import { useCart } from "~/components/cart/cart-store";
import { IconNewsletter } from "~/components/icon";
import { Input } from "~/components/input";
import { ShopifyImage as Image } from "~/components/shopify-image";
import { CartView } from "~/components/root/analytics-views";
import { useWeaverseStudioCheck } from "~/hooks/use-weaverse-studio-check";
import { useRootLoaderData } from "~/root";
import { usePrefixPathWithLocale } from "~/utils/locale";
import { getRouteSeoMeta } from "~/utils/seo-meta";

export const meta: MetaFunction<typeof loader> = ({ loaderData, matches }) => {
  return getRouteSeoMeta(
    matches,
    { title: "Cart", url: loaderData?.url },
    { titleWithStoreName: true },
  );
};

export async function loader({ context, request }: LoaderFunctionArgs) {
  const { data: cartData } = await cartHandlers.get({
    storefrontClient: context.storefront,
    request,
  });
  return data(
    { cart: cartData.cart, url: request.url },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export default function Cart() {
  const { t } = useTranslation();
  const { cartBannerImage } = useThemeSettings();
  const { cart } = useLoaderData<typeof loader>();
  const storeCart = useCart((state) => state.data);
  const cartLoading = useCart((state) => state.loading);

  return (
    <main className="cart flex flex-col">
      <div className="flex flex-col gap-10">
        {cartBannerImage ? (
          <div className="relative flex min-h-48 items-center justify-center overflow-hidden md:min-h-80">
            <Image
              data={cartBannerImage}
              className="absolute inset-0 size-full object-cover"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-black/10" />
            <h1 className="relative z-10 text-center font-heading leading-[110%] font-normal text-text-inverse">
              {t("cart.title")}
            </h1>
          </div>
        ) : (
          <h1 className="sr-only">{t("cart.title")}</h1>
        )}
        <div className="mx-auto w-full max-w-page">
          <CartMain initialCart={cart} layout="page" />
        </div>
      </div>
      <CartNewsletter />
      <CartView cart={storeCart} ready={!cartLoading} />
    </main>
  );
}

function CartNewsletter() {
  const {
    cartNewsletterHeading,
    cartNewsletterDescription,
    cartNewsletterPlaceholder,
    cartNewsletterButtonText,
    cartNewsletterSuccessMessage,
  } = useThemeSettings();
  const fetcher = useFetcher<{ ok?: boolean; error?: string }>({
    key: "cart-newsletter",
  });
  const rootData = useRootLoaderData();
  const isStudio = useWeaverseStudioCheck();
  const klaviyoConfigured = Boolean(rootData?.integrations?.klaviyoNewsletter);
  const newsletterAction = usePrefixPathWithLocale("/api/klaviyo");
  const formRef = useRef<HTMLFormElement>(null);
  const isSubmitting = fetcher.state !== "idle";
  const isSuccess = Boolean(fetcher.state === "idle" && fetcher.data?.ok);
  const error = fetcher.state === "idle" ? fetcher.data?.error : null;

  useEffect(() => {
    if (isSuccess) {
      formRef.current?.reset();
    }
  }, [isSuccess]);

  if (!klaviyoConfigured) {
    return isStudio ? (
      <section className="flex w-full items-center justify-center bg-background-subtle-1 px-5 py-12 lg:py-20">
        <div className="w-full max-w-xl rounded-md border border-border border-dashed p-4 text-center text-sm text-text-subtle">
          Configure Klaviyo private token and newsletter list ID
        </div>
      </section>
    ) : null;
  }

  return (
    <section className="flex w-full items-center justify-center bg-background-subtle-1 px-5 py-12 lg:py-20">
      <div className="flex w-full flex-col items-center gap-4">
        <IconNewsletter
          viewBox="0 0 65 64"
          className="size-16 text-text"
          aria-hidden="true"
        />
        {cartNewsletterHeading ? (
          <h2 className="w-full text-center font-heading leading-[110%] font-normal text-text">
            {cartNewsletterHeading}
          </h2>
        ) : null}
        <div className="flex w-full max-w-[447px] flex-col items-center gap-4">
          {cartNewsletterDescription ? (
            <p className="text-center font-body text-base leading-[160%] font-normal tracking-[-0.16px] text-text">
              {cartNewsletterDescription}
            </p>
          ) : null}
          <fetcher.Form
            ref={formRef}
            method="post"
            action={newsletterAction}
            className="flex w-full items-stretch gap-3"
          >
            <div className="min-w-0 flex-1 rounded-xl bg-background-basic">
              <Input
                variant="custom"
                type="email"
                name="email"
                placeholder={cartNewsletterPlaceholder}
                required
                className="rounded-xl px-4 text-left font-body text-base leading-[160%] font-normal tracking-[-0.16px] text-text placeholder:text-text"
              />
            </div>
            <Button
              type="submit"
              loading={isSubmitting}
              disabled={isSubmitting}
              className="shrink-0 text-base leading-[160%] tracking-[-0.16px]"
            >
              {cartNewsletterButtonText}
            </Button>
          </fetcher.Form>
        </div>
        <div aria-live="polite" className="text-center text-sm">
          {isSuccess ? (
            <p className="text-green-700">{cartNewsletterSuccessMessage}</p>
          ) : null}
          {error ? <p className="text-red-700">{error}</p> : null}
        </div>
      </div>
    </section>
  );
}
