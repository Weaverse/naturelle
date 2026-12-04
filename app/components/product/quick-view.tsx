import { Money } from "~/components/money";
import { RichText } from "~/components/rich-text";
import {
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { Button } from "~/components/button";
import { IconBag, Leaf, Truck, Undo2 } from "~/components/icon";
import { Link } from "~/components/link";
import { Modal } from "~/components/modal";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { BackInStockForm } from "~/components/product/back-in-stock-form";
import { LowStockIndicator } from "~/components/product/low-stock-indicator";
import { ProductShopPayButton } from "~/components/product/product-shop-pay-button";
import { SellingPlanPrice } from "~/components/product/selling-plan-price";
import { SellingPlanSelector } from "~/components/product/selling-plan-selector";
import {
  ProductQuantityInput,
  useProductFormState,
} from "~/components/product-form/pdp-form";
import { ProductMedia } from "~/components/product-form/product-media";
import { ProductVariants } from "~/components/product-form/variants";
import { cn } from "~/utils/cn";
import { usePrefixPathWithLocale } from "~/utils/locale";
import type { ProductData } from "~/utils/product";
import { getSelectedSellingPlan } from "~/utils/selling-plan";
import { getProductBadge, ProductBadge } from "./product-badge";
import { ProductCardRating } from "./product-card-rating";

export function QuickView({
  data,
  onClose,
}: {
  data: ProductData;
  onClose?: () => void;
}) {
  const { t } = useTranslation();
  const theme = useThemeSettings();
  const { product, variants: variantData, storeDomain, shop } = data;
  const [requestedSellingPlanId, setRequestedSellingPlanId] = useState<
    string | null
  >(null);
  const variants = variantData?.product?.variants;
  const {
    isLoading,
    setIsLoading,
    selectedVariant,
    quantity,
    setQuantity,
    atcText,
    handleSelectedVariantChange,
  } = useProductFormState({
    product,
    variants,
    addToCartText: theme.addToCartText || t("product.addToCart"),
    soldOutText: theme.soldOutText || t("product.soldOut"),
    unavailableText: theme.unavailableText || t("product.unavailable"),
    syncVariantWithUrl: false,
  });
  if (!product || !selectedVariant || !variants) {
    return null;
  }

  const selectedSellingPlan = getSelectedSellingPlan(
    product.sellingPlanGroups,
    requestedSellingPlanId,
    product.requiresSellingPlan,
  );
  const selectedSellingPlanId = selectedSellingPlan?.id ?? null;

  const publishedAt = (product as typeof product & { publishedAt?: string })
    .publishedAt;
  const badge = getProductBadge({
    variant: selectedVariant,
    publishedAt,
    settings: theme,
  });
  const isVegan = product.vegan?.value === "true";
  const hasMultipleImages =
    product.media.nodes.filter((media) => media.__typename === "MediaImage")
      .length > 1;

  return (
    <div className="max-h-[90vh] w-[min(94vw,1280px)] overflow-y-auto rounded-2xl bg-background p-5 md:p-6 lg:p-8">
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.9fr)] desktop:gap-8 lg:grid-cols-[minmax(0,720px)_minmax(0,1fr)]">
        <div
          className={cn(
            "relative min-w-0 [&_.swiper-slide_img]:rounded-xl",
            hasMultipleImages
              ? "md:[&_.swiper]:h-[min(836px,calc(90vh-166px))] lg:[&_.swiper]:h-[min(836px,calc(90vh-182px))]"
              : "md:[&_.swiper]:h-[min(836px,calc(90vh-48px))] lg:[&_.swiper]:h-[min(836px,calc(90vh-64px))]",
          )}
        >
          <ProductMedia
            media={product.media.nodes}
            selectedVariant={selectedVariant}
            showThumbnails
            thumbnailLayout="strip"
            showPagination={false}
            imageAspectRatio={theme.imageAspectRatio}
            imageFit="contain"
            spacing={12}
            showSlideCounter={theme.showSlideCounter}
            direction="horizontal"
          />
          {badge && (
            <ProductBadge
              text={badge.text}
              type={badge.type}
              className="absolute right-3 top-3 z-20 md:right-4 md:top-4"
            />
          )}
        </div>

        <div className="min-w-0 py-1 md:pr-1 desktop:flex desktop:items-center">
          <div className="flex flex-col gap-6 desktop:w-full">
            <div className="flex flex-col gap-5">
              <h2 className="h3 font-heading font-normal md:pr-8">
                {product.title}
              </h2>
              <p className="text-sm text-text-subtle">
                {t("product.vendor")}{" "}
                <span className="text-text-primary">{product.vendor}</span>
                {product.productType && (
                  <>
                    <span className="px-2">|</span>
                    {t("product.type")}{" "}
                    <span className="text-text-primary">
                      {product.productType}
                    </span>
                  </>
                )}
              </p>
              <ProductCardRating
                ratingValue={product.rating?.value}
                ratingCountValue={product.ratingCount?.value}
                detailed
              />
              <div className="flex items-center gap-3 font-heading text-xl">
                {theme.showSalePrice && selectedVariant.compareAtPrice && (
                  <Money
                    withoutTrailingZeros
                    data={selectedVariant.compareAtPrice}
                    className="text-text-subtle line-through"
                  />
                )}
                <SellingPlanPrice
                  price={selectedVariant.price}
                  sellingPlan={selectedSellingPlan}
                />
              </div>
              {product.summary?.value &&
                (product.summary.type === "rich_text_field" ? (
                  <RichText
                    data={product.summary.value}
                    className="font-sans text-base font-normal leading-[1.6] tracking-[-0.16px] text-text-subtle [&_p]:m-0"
                  />
                ) : (
                  <p className="whitespace-pre-line font-sans text-base font-normal leading-[1.6] tracking-[-0.16px] text-text-subtle">
                    {product.summary.value}
                  </p>
                ))}
            </div>

            <LowStockIndicator
              availableForSale={selectedVariant.availableForSale}
              stock={selectedVariant.quantityAvailable}
              threshold={theme.lowStockThreshold}
              progressColor={theme.lowStockProgressColor}
              className="space-y-2"
              messageClassName="text-sm"
            />

            <ProductVariants
              product={product}
              selectedVariant={selectedVariant}
              onSelectedVariantChange={handleSelectedVariantChange}
              variants={variants}
              hideUnavailableOptions={theme.hideUnavailableOptions}
            />

            <SellingPlanSelector
              sellingPlanGroups={product.sellingPlanGroups}
              selectedSellingPlanId={selectedSellingPlanId}
              onChange={setRequestedSellingPlanId}
              requiresSellingPlan={product.requiresSellingPlan}
              disabled={isLoading}
            />

            <div className="flex flex-col gap-3 pt-4">
              <div className="grid grid-cols-[auto_1fr] gap-2.5">
                <ProductQuantityInput
                  disabled={isLoading || !selectedVariant.availableForSale}
                  value={quantity}
                  max={selectedVariant.quantityAvailable}
                  onChange={setQuantity}
                />
                <AddToCartButton
                  disabled={
                    !selectedVariant.availableForSale ||
                    (product.requiresSellingPlan && !selectedSellingPlanId)
                  }
                  lines={[
                    {
                      merchandiseId: selectedVariant.id,
                      quantity,
                      selectedVariant,
                      sellingPlanId: selectedSellingPlanId || undefined,
                    },
                  ]}
                  onFetchingStateChange={(state) =>
                    setIsLoading(state !== "idle")
                  }
                  onAdded={onClose}
                  data-test="add-to-cart"
                  className="w-full rounded-xl"
                >
                  <span>{atcText}</span>
                </AddToCartButton>
              </div>

              {selectedVariant.availableForSale && !selectedSellingPlanId && (
                <ProductShopPayButton
                  key={selectedVariant.id}
                  disabled={isLoading}
                  width="100%"
                  variants={[{ id: selectedVariant.id, quantity }]}
                />
              )}
            </div>

            <BackInStockForm
              variantId={selectedVariant.id}
              availableForSale={selectedVariant.availableForSale}
            />

            {(theme.showShippingPolicy ||
              theme.showRefundPolicy ||
              isVegan) && (
              <div className="flex flex-col gap-2 text-base leading-[1.6] tracking-[-0.16px] text-text-primary">
                {theme.showShippingPolicy && shop.shippingPolicy?.handle && (
                  <Link
                    to={`/policies/${shop.shippingPolicy.handle}`}
                    className="flex items-start gap-2 hover:text-text-primary"
                  >
                    <Truck aria-hidden="true" className="size-6 shrink-0" />
                    {t("product.viewShippingPolicy")}
                  </Link>
                )}
                {theme.showRefundPolicy && shop.refundPolicy?.handle && (
                  <Link
                    to={`/policies/${shop.refundPolicy.handle}`}
                    className="flex items-start gap-2 hover:text-text-primary"
                  >
                    <Undo2 aria-hidden="true" className="size-6 shrink-0" />
                    {t("product.viewReturnsPolicy")}
                  </Link>
                )}
                {isVegan && (
                  <div className="flex items-start gap-2">
                    <Leaf aria-hidden="true" className="size-6 shrink-0" />
                    <span>{t("product.veganProduct")}</span>
                  </div>
                )}
              </div>
            )}

            <Link
              to={`/products/${product.handle}`}
              onClick={onClose}
              className="w-fit text-base text-text-primary underline underline-offset-4"
            >
              {t("product.viewDetails")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function QuickViewTrigger({
  productHandle,
  buttonText,
}: {
  productHandle: string;
  buttonText?: string;
}) {
  const { t } = useTranslation();
  const resolvedButtonText = buttonText ?? t("product.selectOptions");
  const productQueryPath = usePrefixPathWithLocale("/api/query/products");
  const [open, setOpen] = useState(false);
  const { load, data, state } = useFetcher<ProductData | { error: string }>();
  const productData = data && !("error" in data) ? data : null;
  const hasError = Boolean(data && "error" in data);
  useEffect(() => {
    if (open && !data && state !== "loading") {
      load(`${productQueryPath}?handle=${encodeURIComponent(productHandle)}`);
    }
  }, [open, data, load, productHandle, productQueryPath, state]);

  return (
    <>
      <div className="absolute right-3 bottom-3 z-10 transition-opacity duration-300 desktop:inset-x-3 desktop:bottom-4 desktop:pointer-events-none desktop:opacity-0 desktop:group-hover/product-card:pointer-events-auto desktop:group-hover/product-card:opacity-100 desktop:group-focus-within/product-card:pointer-events-auto desktop:group-focus-within/product-card:opacity-100">
        <Button
          type="button"
          variant="custom"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setOpen(true);
          }}
          loading={state === "loading"}
          className="h-auto rounded-full border border-border-subtle bg-background-basic p-3 text-text shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border desktop:hidden"
          classNameContainer="flex items-center justify-center"
          aria-label={resolvedButtonText}
        >
          <IconBag
            aria-hidden="true"
            className="size-3.5 aspect-square"
            viewBox="0 0 24 24"
          />
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setOpen(true);
          }}
          loading={state === "loading"}
          className="hidden h-12 w-full min-w-0 overflow-hidden rounded-xl px-6 text-sm shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-button-primary-background desktop:inline-flex"
          classNameContainer="min-w-0 truncate"
        >
          {resolvedButtonText}
        </Button>
      </div>
      {open && productData && (
        <Modal onClose={() => setOpen(false)}>
          <QuickView data={productData} onClose={() => setOpen(false)} />
        </Modal>
      )}
      {open && hasError && (
        <Modal onClose={() => setOpen(false)}>
          <div className="flex min-h-48 w-[min(90vw,28rem)] flex-col items-center justify-center gap-4 rounded-xl bg-background p-6 text-center">
            <p>{t("system.loadError")}</p>
            <Button
              type="button"
              variant="primary"
              className="font-normal"
              loading={state === "loading"}
              onClick={() =>
                load(
                  `${productQueryPath}?handle=${encodeURIComponent(productHandle)}`,
                )
              }
            >
              {t("system.tryAgain")}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
