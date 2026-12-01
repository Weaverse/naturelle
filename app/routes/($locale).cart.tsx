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

export const meta: MetaFunction = () => [{ title: "Hydrogen | Cart" }];

export async function loader({ context, request }: LoaderFunctionArgs) {
  const { data: cartData } = await cartHandlers.get({
    storefrontClient: context.storefront,
    request,
  });
  return data(
    { cart: cartData.cart },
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
        <IconNewsletter className="size-16 text-text" aria-hidden="true" />
        <div className="flex max-w-xl flex-col items-center gap-2 text-center">
          <h2 className="font-heading text-3xl text-text">
            {cartNewsletterHeading}
          </h2>
          <p className="text-text-subtle">{cartNewsletterDescription}</p>
        </div>
        <fetcher.Form
          ref={formRef}
          method="post"
          action={newsletterAction}
          className="flex w-full max-w-xl flex-col gap-2 sm:flex-row"
        >
          <Input
            type="email"
            name="email"
            required
            placeholder={cartNewsletterPlaceholder}
            className="min-w-0 flex-1"
          />
          <Button type="submit" disabled={isSubmitting} loading={isSubmitting}>
            {cartNewsletterButtonText}
          </Button>
        </fetcher.Form>
        {isSuccess ? (
          <p role="status" className="text-sm text-text-subtle">
            {cartNewsletterSuccessMessage}
          </p>
        ) : fetcher.data?.error ? (
          <p role="alert" className="text-sm text-red-600">
            {fetcher.data.error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
