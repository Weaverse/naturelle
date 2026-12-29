import { ShopifyImage as Image } from "~/components/shopify-image";
import type {
  WeaverseComponentLoaderArgs,
  WeaverseImage,
  WeaverseProduct,
} from "@weaverse/hydrogen/react-router";
import {
  createSchema,
  IMAGES_PLACEHOLDERS,
  useChildInstances,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import type { CSSProperties, RefObject } from "react";
import type { ProductQuery } from "storefront-api.generated";
import { buttonVariants } from "~/components/button";
import { IconCaret } from "~/components/icon";
import { Link } from "~/components/link";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import { StarRating } from "~/components/star-rating";
import { PRODUCT_QUERY } from "~/graphql/queries";
import { useWeaverseStudioCheck } from "~/hooks/use-weaverse-studio-check";
import { useRootLoaderData } from "~/root";
import { CACHE_DEFAULT } from "~/utils/cache";
import { cn } from "~/utils/cn";
import { DEFAULT_LOCALE } from "~/utils/const";
import { formatNumber } from "~/utils/locale";
import { sectionImage } from "~/utils/section-placeholder";
import { unwrapStorefront } from "~/utils/storefront";
import { isCompleteReview } from "./review";

interface TestimonialsData {
  backgroundImage?: WeaverseImage;
  product?: WeaverseProduct;
  reviewsPosition: string;
  textColor?: string;
  borderColor?: string;
  ratingText?: string;
  rating?: number;
  reviewCount?: number;
  ratingButtonText?: string;
  ratingOverlayColor?: string;
  reviewBackgroundColor?: string;
  desktopContentPadding?: number;
}

export const loader = async ({
  weaverse,
  data,
}: WeaverseComponentLoaderArgs<TestimonialsData>) => {
  if (!data?.product?.handle?.trim()) {
    return null;
  }

  let metafield =
    weaverse.env.PRODUCT_CUSTOM_DATA_METAFIELD || "custom.details";
  const productData = unwrapStorefront<ProductQuery>(
    await weaverse.storefront.graphql(PRODUCT_QUERY, {
      variables: {
        handle: data.product.handle,
        selectedOptions: [],
        namespace: metafield.split(".")[0],
        key: metafield.split(".")[1],
      },
      cache: CACHE_DEFAULT,
    }),
  );

  return {
    product: productData.product,
  };
};

type TestimonialsLoaderData = Awaited<ReturnType<typeof loader>>;

type TestimonialsProps = Omit<
  SectionProps<TestimonialsLoaderData>,
  keyof TestimonialsData
> &
  TestimonialsData;

let reviewsPositionContent: { [reviewsPosition: string]: string } = {
  left: "justify-start",
  right: "justify-end",
};

const Testimonials = ({
  ref,
  ...props
}: TestimonialsProps & { ref?: RefObject<HTMLElement | null> }) => {
  const { t } = useTranslation();
  const locale = useRootLoaderData()?.selectedLocale ?? DEFAULT_LOCALE;
  let {
    backgroundImage,
    product: _product,
    reviewsPosition,
    textColor,
    borderColor,
    ratingText = "Overall rating",
    rating = 4.9,
    reviewCount = 3,
    ratingButtonText = "Explore this product",
    ratingOverlayColor,
    reviewBackgroundColor = "#000000",
    desktopContentPadding = 80,
    loaderData,
    children,
    ...rest
  } = props;
  let selectedProduct = loaderData?.product;
  let productImage = selectedProduct?.media.nodes.find(
    (media) => media.__typename === "MediaImage",
  )?.image;
  const displayImage = sectionImage(
    productImage ?? backgroundImage,
    IMAGES_PLACEHOLDERS.product_1,
    "Testimonial image placeholder",
  );
  const isDesignMode = useWeaverseStudioCheck();
  const reviewInstances = useChildInstances().filter(
    ({ data }) => data.type === "testimonials--review",
  );

  let productUrl = selectedProduct
    ? `/products/${selectedProduct.handle}`
    : "#";
  const numericRating = Number(rating);
  const displayedRating = Number.isFinite(numericRating)
    ? Math.min(5, Math.max(1, numericRating))
    : 0;
  const numericReviewCount = Number(reviewCount);
  const displayedRatingCount = Number.isFinite(numericReviewCount)
    ? Math.max(3, Math.round(numericReviewCount))
    : 3;
  const hasReviewItems = reviewInstances.length > 0;
  const hasCompleteReview = reviewInstances.some(({ data }) =>
    isCompleteReview({
      reviewerName: data.reviewerName,
      reviewDate: data.reviewDate,
      rating: data.rating,
      title: data.title,
      description: data.description,
      showVerifiedBuyer: data.showVerifiedBuyer,
      verifiedBuyerText: data.verifiedBuyerText,
    }),
  );
  const hasReviews = isDesignMode ? hasReviewItems : hasCompleteReview;

  let sectionStyle: CSSProperties = {
    "--text-color": textColor,
    "--border-color": borderColor,
    "--rating-overlay-background": `color-mix(in srgb, ${ratingOverlayColor} 40%, transparent)`,
    "--review-background-color": `color-mix(in srgb, ${reviewBackgroundColor} 20%, transparent)`,
    "--desktop-content-padding": `${desktopContentPadding}px`,
  } as CSSProperties;

  if (!hasReviews) {
    if (!isDesignMode) {
      return null;
    }

    return (
      <Section ref={ref} {...rest} style={sectionStyle}>
        <div className="rounded-lg border border-border-subtle border-dashed bg-background-basic px-6 py-12 text-center text-text">
          <p className="font-heading text-xl uppercase">Testimonials</p>
          <p className="mt-2 text-text-subtle text-sm">
            Add at least one complete testimonial
          </p>
        </div>
      </Section>
    );
  }

  return (
    <Section
      ref={ref}
      {...rest}
      verticalPadding="none"
      className="relative max-w-full overflow-hidden bg-background-basic px-0"
      containerClassName="min-w-0 max-w-full p-0 lg:max-w-full"
      style={sectionStyle}
    >
      <div aria-hidden="true" className="absolute inset-0 hidden desktop:block">
        <div className="grid h-full min-w-0 grid-cols-2">
          <div className="relative min-h-0 min-w-0 overflow-hidden">
            <Image
              data={displayImage}
              className="absolute inset-0 h-full w-full object-contain object-center"
              sizes="50vw"
              style={{ aspectRatio: "auto" }}
            />
          </div>
          <div className="relative min-h-0 min-w-0 overflow-hidden">
            <Image
              data={displayImage}
              className="absolute inset-0 h-full w-full object-contain object-center"
              sizes="50vw"
              style={{ aspectRatio: "auto" }}
            />
          </div>
        </div>
      </div>
      <div className="relative h-[834px] w-full desktop:hidden">
        <Image
          data={displayImage}
          className="h-full w-full object-cover object-center md:object-contain"
          sizes="100vw"
        />
      </div>
      {reviewsPosition === "right" && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 grid min-w-0 grid-cols-1 desktop:grid-cols-2">
          <div className="flex min-w-0 flex-col items-start gap-3 p-5 pt-8 md:p-12 lg:p-[72px]">
            <div className="flex w-full max-w-[320px] flex-col gap-3 rounded-2xl border border-(--border-color) bg-(--rating-overlay-background) p-6 text-(--text-color) shadow-[0_10px_24px_rgba(0,0,0,0.2)] backdrop-blur-xl">
              <p className="text-xs font-semibold leading-none uppercase tracking-wide opacity-90">
                {ratingText}
              </p>
              <div className="flex leading-none [&_svg]:size-6">
                <StarRating rating={displayedRating} />
              </div>
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <strong className="h5 font-heading font-normal">
                  {displayedRating.toFixed(1)}
                </strong>
                <span className="text-xs font-semibold leading-none opacity-90">
                  {t("reviews.outOfFive")}
                </span>
                <span className="text-xs font-semibold leading-none opacity-90">
                  ({formatNumber(displayedRatingCount, locale)}{" "}
                  {t("reviews.label")})
                </span>
              </div>
            </div>
            {ratingButtonText && (
              <Link
                to={productUrl}
                prefetch="intent"
                className={cn(
                  buttonVariants({ variant: "primary" }),
                  "pointer-events-auto w-fit max-w-[320px] justify-between gap-3 px-[18px] text-base leading-[1.6] tracking-[-0.16px] shadow-[0_10px_24px_rgba(0,0,0,0.2)]",
                )}
              >
                <span>{ratingButtonText}</span>
                <IconCaret
                  direction="right"
                  className="size-4.5 shrink-0"
                  aria-hidden="true"
                />
              </Link>
            )}
          </div>
        </div>
      )}
      <div
        className={clsx(
          "relative z-10 mt-0 flex w-full min-w-0 items-stretch",
          reviewsPositionContent[reviewsPosition],
        )}
      >
        <div
          className={clsx(
            "relative w-full min-w-0 bg-black/20 backdrop-blur-2xl",
            reviewsPosition === "full" ? "desktop:w-full" : "desktop:w-1/2",
          )}
        >
          <div aria-hidden="true" className="absolute inset-0 desktop:hidden">
            <Image
              data={displayImage}
              className="h-full w-full object-cover"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-black/20 backdrop-blur-2xl" />
          </div>
          <div className="relative z-10 flex min-w-0 max-w-full flex-col gap-10 px-5 py-16 text-(--text-color) [&>.heading]:hidden md:px-6 lg:px-(--desktop-content-padding)">
            <h2 className="h3 line-clamp-1 min-w-0 font-serif">
              {selectedProduct?.title || "Product name"}
            </h2>
            <div className="flex min-w-0 max-w-full flex-col gap-5">
              {children}
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
};

export default Testimonials;

export const schema = createSchema({
  type: "testimonials",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-testimonials.v1.webp?v=1798171404",
  title: "Testimonials",
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs.filter(
        ({ name }) =>
          name !== "divider" &&
          name !== "borderRadius" &&
          name !== "gap" &&
          name !== "verticalPadding",
      ),
    },
    {
      group: "Testimonials",
      inputs: [
        {
          label: "Choose product",
          type: "product",
          name: "product",
          shouldRevalidate: true,
        },
        {
          type: "image",
          name: "backgroundImage",
          label: "Background image",
        },
        {
          type: "toggle-group",
          label: "Reviews position",
          name: "reviewsPosition",
          configs: {
            options: [
              { label: "Left", value: "left" },
              { label: "Right", value: "right" },
              { label: "Full width", value: "full" },
            ],
          },
          defaultValue: "right",
        },
        {
          type: "text",
          name: "ratingText",
          label: "Rating heading",
          defaultValue: "Overall rating",
          condition: "reviewsPosition.eq.right",
        },
        {
          type: "range",
          name: "rating",
          label: "Overall rating",
          defaultValue: 4.9,
          configs: {
            min: 1,
            max: 5,
            step: 0.1,
          },
          condition: "reviewsPosition.eq.right",
        },
        {
          type: "range",
          name: "reviewCount",
          label: "Review count",
          defaultValue: 3,
          configs: {
            min: 3,
            max: 1000,
            step: 1,
          },
          condition: "reviewsPosition.eq.right",
        },
        {
          type: "text",
          name: "ratingButtonText",
          label: "Rating button text",
          defaultValue: "Explore this product",
          condition: "reviewsPosition.eq.right",
        },
        {
          type: "color",
          name: "textColor",
          label: "Text color",
          defaultValue: "#FFFFFF",
        },
        {
          type: "color",
          name: "borderColor",
          label: "Border color",
          defaultValue: "#443E40",
        },
        {
          type: "color",
          name: "ratingOverlayColor",
          label: "Rating overlay color",
          defaultValue: "#000000",
          condition: "reviewsPosition.eq.right",
        },
        {
          type: "color",
          name: "reviewBackgroundColor",
          label: "Review background color",
          defaultValue: "#000000",
        },
        {
          type: "range",
          label: "Desktop content padding horizontal",
          name: "desktopContentPadding",
          configs: {
            min: 20,
            max: 120,
            step: 4,
            unit: "px",
          },
          defaultValue: 80,
        },
      ],
    },
  ],
  childTypes: ["testimonials--review"],
  presets: {
    backgroundImage: IMAGES_PLACEHOLDERS.product_1,
    reviewsPosition: "right",
    rating: 4.9,
    reviewCount: 3,
    children: [
      {
        type: "testimonials--review",
        reviewerName: "Customer name",
        reviewDate: Date.UTC(2026, 0, 18),
        rating: 4.9,
        title: "Review title",
        description: "Share a customer testimonial here.",
        showVerifiedBuyer: true,
        verifiedBuyerText: "Verified Buyer",
      },
      {
        type: "testimonials--review",
        reviewerName: "Customer name",
        reviewDate: Date.UTC(2026, 1, 3),
        rating: 5,
        title: "Review title",
        description: "Share a customer testimonial here.",
        showVerifiedBuyer: true,
        verifiedBuyerText: "Verified Buyer",
      },
      {
        type: "testimonials--review",
        reviewerName: "Customer name",
        reviewDate: Date.UTC(2026, 1, 21),
        rating: 4.8,
        title: "Review title",
        description: "Share a customer testimonial here.",
        showVerifiedBuyer: true,
        verifiedBuyerText: "Verified Buyer",
      },
    ],
  },
});
