import { Disclosure } from "@headlessui/react";
import { Money } from "~/components/money";
import { RichText } from "~/components/rich-text";
import {
  createSchema,
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import type { RefObject } from "react";
import { useLoaderData } from "react-router";
import type { ProductQuery, VariantsQuery } from "storefront-api.generated";
import { IconCaret, Leaf, Truck, Undo2 } from "~/components/icon";
import { Link } from "~/components/link";
import { AddToCartButton } from "~/components/product/add-to-cart-button";
import { BackInStockForm } from "~/components/product/back-in-stock-form";
import { ProductShopPayButton } from "~/components/product/product-shop-pay-button";
import { LowStockIndicator } from "~/components/product/low-stock-indicator";
import {
  getProductBadge,
  ProductBadge,
} from "~/components/product/product-badge";
import { SellingPlanPrice } from "~/components/product/selling-plan-price";
import { SellingPlanSelector } from "~/components/product/selling-plan-selector";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import { StarRating } from "~/components/star-rating";
import { Text } from "~/components/text";
import { useSellingPlanSelection } from "~/hooks/use-selling-plan";
import { useRootLoaderData } from "~/root";
import type { ProductLoaderType } from "~/routes/($locale).products.$handle";
import { cn } from "~/utils/cn";
import { DEFAULT_LOCALE } from "~/utils/const";
import { formatNumber } from "~/utils/locale";
import {
  ProductQuantityInput,
  ProductShareLinks,
  useProductFormState,
} from "../../components/product-form/pdp-form";
import { ProductPlaceholder } from "../../components/product-form/placeholder";
import { ProductMedia } from "../../components/product-form/product-media";
import { ProductVariants } from "../../components/product-form/variants";
import { MetaFieldTable } from "./metafield";

interface ProductInformationProps extends SectionProps {
  addToCartText: string;
  soldOutText: string;
  unavailableText: string;
  widthButton: string;
  showVendor: boolean;
  showSalePrice: boolean;
  showDetails: boolean;
  showShippingPolicy: boolean;
  showRefundPolicy: boolean;
  showBackInStockForm: boolean;
  hideUnavailableOptions: boolean;
  // product media props
  showProductBadge: boolean;
  showThumbnails: boolean;
  imageAspectRatio: string;
  mediaDirection: "horizontal" | "vertical";
  spacing: number;
  showSlideCounter: boolean;
}

let ProductInformation = ({
  ref,
  ...props
}: ProductInformationProps & { ref?: RefObject<HTMLDivElement | null> }) => {
  const { t } = useTranslation();
  const theme = useThemeSettings();
  const locale = useRootLoaderData()?.selectedLocale ?? DEFAULT_LOCALE;
  let {
    product,
    shop,
    variants: _variants,
    storeDomain,
  } = useLoaderData<
    ProductQuery & {
      variants: VariantsQuery;
      storeDomain: string;
    }
  >();
  let variants = _variants?.product?.variants;
  let {
    addToCartText,
    soldOutText,
    unavailableText,
    widthButton,
    showVendor,
    showSalePrice,
    showDetails,
    showShippingPolicy,
    showRefundPolicy,
    showBackInStockForm = true,
    hideUnavailableOptions,
    showProductBadge = true,
    showThumbnails,
    imageAspectRatio,
    mediaDirection,
    spacing,
    showSlideCounter,
    children,
    className,
    containerClassName,
    ...rest
  } = props;
  const { judgemeReviews } = useLoaderData<ProductLoaderType>();
  let {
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
    addToCartText,
    soldOutText,
    unavailableText,
  });
  const {
    selectedSellingPlan,
    selectedSellingPlanId,
    setSelectedSellingPlanId,
  } = useSellingPlanSelection(
    product?.sellingPlanGroups,
    product?.requiresSellingPlan,
  );
  if (!product || !selectedVariant) {
    return (
      <section className="w-full py-12 md:py-24 lg:py-32" ref={ref} {...rest}>
        <ProductPlaceholder />
      </section>
    );
  }
  if (product && variants) {
    const { title, vendor } = product;
    const { shippingPolicy, refundPolicy } = shop;
    const productUrl = `${storeDomain.replace(/\/$/, "")}/products/${product.handle}`;
    const isVegan = product.vegan?.value === "true";
    const showShippingLink =
      showShippingPolicy && Boolean(shippingPolicy?.handle);
    const showRefundLink = showRefundPolicy && Boolean(refundPolicy?.handle);
    const showProductLinks = showShippingLink || showRefundLink || isVegan;
    const badge = getProductBadge({
      variant: selectedVariant,
      publishedAt: product.publishedAt,
      settings: theme,
    });
    const overview = product.overview?.value
      ? {
          content: product.overview.value,
          type: product.overview.type,
        }
      : product.descriptionHtml
        ? {
            content: product.descriptionHtml,
            type: "html",
          }
        : null;
    return (
      <Section
        ref={ref}
        {...rest}
        verticalPadding="none"
        className={cn(className, "px-5 pt-10 pb-16 md:px-6 lg:px-0")}
        containerClassName={cn(containerClassName, "py-0")}
      >
        <div
          className={clsx(
            "grid grid-cols-1 items-start gap-8",
            "md:grid-cols-[minmax(0,3fr)_minmax(360px,2fr)] md:gap-12",
          )}
        >
          <div className="min-w-0 flex flex-col gap-10">
            <div className="relative">
              <ProductMedia
                media={product?.media.nodes}
                selectedVariant={selectedVariant}
                showThumbnails={showThumbnails}
                imageAspectRatio={imageAspectRatio}
                spacing={spacing}
                showSlideCounter={showSlideCounter}
                direction={mediaDirection}
              />
              {showProductBadge && badge && (
                <ProductBadge
                  text={badge.text}
                  type={badge.type}
                  className="absolute right-[5.17%] top-[17px] z-20 font-normal tracking-[-0.12px]"
                />
              )}
            </div>
            <div className="empty:hidden border-t border-border-subtle">
              {showDetails && overview && (
                <ProductDescription
                  title={t("product.overview")}
                  content={overview.content}
                  type={overview.type}
                />
              )}
              {showDetails && product.ingredients?.value && (
                <ProductDescription
                  title={t("product.ingredients")}
                  content={product.ingredients.value}
                  type={product.ingredients.type}
                />
              )}
              {showDetails && product.instructions?.value && (
                <ProductDescription
                  title={t("product.howToUse")}
                  content={product.instructions.value}
                  type={product.instructions.type}
                />
              )}
            </div>
          </div>
          <div
            className="min-w-0"
            style={
              {
                "--width-button": widthButton,
              } as React.CSSProperties
            }
          >
            <div className="flex flex-col justify-start gap-6">
              <div className="flex flex-col gap-4 sm:gap-5">
                <h1
                  data-motion="fade-up"
                  className="h3 font-heading font-normal"
                >
                  {title}
                </h1>
                {((showVendor && vendor) || product.productType) && (
                  <Text
                    data-motion="fade-up"
                    className="flex flex-wrap items-center gap-3 text-base font-semibold leading-[1.6] tracking-[-0.01em] text-text-subtle"
                  >
                    {showVendor && vendor && (
                      <span>
                        {t("product.vendor")} {vendor}
                      </span>
                    )}
                    {product.productType && (
                      <>
                        {showVendor && vendor && (
                          <span
                            aria-hidden="true"
                            className="h-4 w-px bg-border-subtle"
                          />
                        )}
                        <span>
                          {t("product.type")} {product.productType}
                        </span>
                      </>
                    )}
                  </Text>
                )}
                {judgemeReviews.reviewNumber > 0 && (
                  <div
                    data-motion="fade-up"
                    className="flex items-center gap-3 text-base leading-none"
                  >
                    <StarRating
                      rating={judgemeReviews.rating}
                      className="h-5 [&>svg]:size-5"
                    />
                    <span>
                      {judgemeReviews.rating.toFixed(1)}/5.0 (
                      {judgemeReviews.reviewNumber === 1
                        ? t("reviews.count", {
                            count: formatNumber(
                              judgemeReviews.reviewNumber,
                              locale,
                            ),
                          })
                        : t("reviews.count_other", {
                            count: formatNumber(
                              judgemeReviews.reviewNumber,
                              locale,
                            ),
                          })}
                      )
                    </span>
                  </div>
                )}
                {children}
                <div
                  data-motion="fade-up"
                  className="flex gap-3 font-heading text-xl/[1.1] font-medium md:text-2xl/[1.1] lg:text-3xl/[1.1]"
                >
                  {showSalePrice && selectedVariant?.compareAtPrice && (
                    <Money
                      withoutTrailingZeros
                      data={selectedVariant.compareAtPrice}
                      className="text-text-subtle line-through"
                    />
                  )}

                  {selectedVariant ? (
                    <SellingPlanPrice
                      price={selectedVariant.price}
                      sellingPlan={selectedSellingPlan}
                    />
                  ) : null}
                </div>
              </div>
              {product.summary?.value &&
                (product.summary.type === "rich_text_field" ? (
                  <RichText
                    data-motion="fade-up"
                    data={product.summary.value}
                    className="font-sans text-base font-normal leading-[1.6] tracking-[-0.16px] text-text-subtle [&_p]:m-0"
                  />
                ) : (
                  <p
                    data-motion="fade-up"
                    className="whitespace-pre-line font-sans text-base font-normal leading-[1.6] tracking-[-0.16px] text-text-subtle"
                  >
                    {product.summary.value}
                  </p>
                ))}
              <LowStockIndicator
                availableForSale={selectedVariant.availableForSale}
                stock={selectedVariant.quantityAvailable}
                threshold={theme.lowStockThreshold}
                progressColor={theme.lowStockProgressColor}
              />
              <ProductVariants
                product={product}
                selectedVariant={selectedVariant}
                onSelectedVariantChange={handleSelectedVariantChange}
                variants={variants}
                hideUnavailableOptions={hideUnavailableOptions}
                data-motion="fade-up"
              />
              <SellingPlanSelector
                sellingPlanGroups={product.sellingPlanGroups}
                selectedSellingPlanId={selectedSellingPlanId}
                onChange={setSelectedSellingPlanId}
                requiresSellingPlan={product.requiresSellingPlan}
                disabled={isLoading}
              />
              <div className="flex flex-col gap-4 py-4">
                <div className="grid grid-cols-[auto_1fr] gap-2.5 sm:w-(--width-button)">
                  <ProductQuantityInput
                    value={quantity}
                    max={selectedVariant.quantityAvailable}
                    disabled={isLoading || !selectedVariant.availableForSale}
                    onChange={setQuantity}
                  />
                  <div data-motion="fade-up">
                    <AddToCartButton
                      disabled={
                        !selectedVariant?.availableForSale ||
                        (product.requiresSellingPlan && !selectedSellingPlanId)
                      }
                      lines={[
                        {
                          merchandiseId: selectedVariant?.id,
                          quantity,
                          selectedVariant,
                          sellingPlanId: selectedSellingPlanId || undefined,
                        },
                      ]}
                      onFetchingStateChange={(state) =>
                        setIsLoading(state !== "idle")
                      }
                      variant="primary"
                      data-test="add-to-cart"
                      className="w-full rounded-xl"
                    >
                      <span>{atcText}</span>
                    </AddToCartButton>
                  </div>
                </div>
                {selectedVariant?.availableForSale &&
                  !selectedSellingPlanId && (
                    <ProductShopPayButton
                      data-motion="fade-up"
                      className="sm:w-(--width-button)"
                      disabled={isLoading}
                      width="100%"
                      variants={[{ id: selectedVariant?.id, quantity }]}
                    />
                  )}
              </div>
              <BackInStockForm
                variantId={selectedVariant?.id}
                availableForSale={selectedVariant?.availableForSale}
                enabled={showBackInStockForm}
              />
              {showProductLinks && (
                <div className="flex flex-col gap-3 text-base leading-[1.6] tracking-[-0.16px] text-text-primary">
                  {showShippingLink && (
                    <Link
                      to={`/policies/${shippingPolicy.handle}`}
                      className="flex items-start gap-2 hover:text-text-primary"
                    >
                      <Truck aria-hidden="true" className="size-6 shrink-0" />
                      {t("product.viewShippingPolicy")}
                    </Link>
                  )}
                  {showRefundLink && (
                    <Link
                      to={`/policies/${refundPolicy.handle}`}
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
              <ProductShareLinks
                productUrl={productUrl}
                title={title}
                className="gap-2 pt-2 text-base [&>span]:mr-2"
              />
            </div>
            {product?.metafield && <MetaFieldTable data={product?.metafield} />}
          </div>
        </div>
      </Section>
    );
  }
  return <div ref={ref} {...rest} />;
};

function ProductDescription({
  title,
  content,
  type,
}: {
  title: string;
  content: string;
  type: string;
}) {
  return (
    <Disclosure as="div" className="border-b border-border-subtle">
      {({ open }) => (
        <>
          <Disclosure.Button className="flex w-full items-center justify-between pt-5 pb-6 text-left">
            <span className="font-heading text-xl leading-[160%] font-normal tracking-[-0.2px] text-text">
              {title}
            </span>
            <IconCaret
              aria-hidden="true"
              className="size-5 shrink-0 text-text transition-transform duration-300"
              direction={open ? "down" : "right"}
            />
          </Disclosure.Button>
          <div
            inert={!open}
            className={cn(
              "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
              open
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0",
            )}
          >
            <div className="min-h-0 overflow-hidden">
              <Disclosure.Panel static className="pb-5">
                {type === "rich_text_field" ? (
                  <RichText
                    data={content}
                    className="prose max-w-none text-sm text-text-subtle"
                  />
                ) : type === "html" ? (
                  <div
                    className="prose max-w-none text-sm text-text-subtle"
                    dangerouslySetInnerHTML={{ __html: content }}
                  />
                ) : (
                  <div className="whitespace-pre-line text-sm text-text-subtle">
                    {content}
                  </div>
                )}
              </Disclosure.Panel>
            </div>
          </div>
        </>
      )}
    </Disclosure>
  );
}

export default ProductInformation;

export const schema = createSchema({
  type: "product-information",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-product-information.v1.webp?v=1798171404",
  title: "Product information",
  childTypes: ["judgeme"],
  limit: 1,
  enabled: ({ page }) => page.type === "PRODUCT",
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs.filter(
        ({ name }) =>
          name !== "borderRadius" &&
          name !== "gap" &&
          name !== "verticalPadding",
      ),
    },
    {
      group: "Product form",
      inputs: [
        {
          type: "text",
          label: "Add to cart text",
          name: "addToCartText",
          defaultValue: "Add to cart",
          placeholder: "Add to cart",
        },
        {
          type: "text",
          label: "Sold out text",
          name: "soldOutText",
          defaultValue: "Sold out",
          placeholder: "Sold out",
        },
        {
          type: "text",
          label: "Unavailable text",
          name: "unavailableText",
          defaultValue: "Unavailable",
          placeholder: "Unavailable",
        },
        {
          label: "Width button",
          name: "widthButton",
          type: "toggle-group",
          defaultValue: "100%",
          configs: {
            options: [
              { value: "25%", label: "1/4" },
              { value: "50%", label: "1/2" },
              { value: "75%", label: "3/4" },
              { value: "100%", label: "Full" },
            ],
          },
        },
        {
          type: "switch",
          label: "Show vendor",
          name: "showVendor",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show sale price",
          name: "showSalePrice",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show details",
          name: "showDetails",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show back-in-stock form",
          name: "showBackInStockForm",
          defaultValue: true,
          helpText:
            "Appears for sold-out variants when KLAVIYO_PRIVATE_API_TOKEN is configured.",
        },
        {
          label: "Hide unavailable options",
          type: "switch",
          name: "hideUnavailableOptions",
        },
      ],
    },
    {
      group: "Product links",
      inputs: [
        {
          type: "switch",
          label: "Show shipping policy",
          name: "showShippingPolicy",
          defaultValue: true,
        },
        {
          type: "switch",
          label: "Show refund policy",
          name: "showRefundPolicy",
          defaultValue: true,
        },
      ],
    },
    {
      group: "Product Media",
      inputs: [
        {
          label: "Show product badge",
          name: "showProductBadge",
          type: "switch",
          defaultValue: true,
        },
        {
          type: "select",
          name: "imageAspectRatio",
          label: "Aspect ratio",
          defaultValue: "1/1",
          configs: {
            options: [
              { value: "1/1", label: "Square (1/1)" },
              { value: "3/4", label: "Portrait (3/4)" },
              { value: "4/3", label: "Landscape (4/3)" },
              { value: "16/9", label: "Widescreen (16/9)" },
            ],
          },
        },
        {
          label: "Media direction",
          name: "mediaDirection",
          type: "toggle-group",
          defaultValue: "horizontal",
          configs: {
            options: [
              { value: "horizontal", label: "Horizontal" },
              { value: "vertical", label: "Vertical" },
            ],
          },
        },
        {
          label: "Show slide counter",
          name: "showSlideCounter",
          type: "switch",
          defaultValue: true,
        },
        {
          label: "Show thumbnails",
          name: "showThumbnails",
          type: "switch",
          defaultValue: true,
        },
        {
          label: "Gap between images",
          name: "spacing",
          type: "range",
          configs: {
            min: 0,
            step: 2,
            max: 100,
          },
          defaultValue: 10,
          condition: "showThumbnails.eq.true",
        },
      ],
    },
  ],
});
