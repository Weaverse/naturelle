import { gql } from "@shopify/hydrogen";
import type { Image as ShopifyImage } from "@shopify/hydrogen/storefront-api-types";
import {
  type WeaverseComponentLoaderArgs,
  createSchema,
  type WeaverseComponentProps,
  IMAGES_PLACEHOLDERS,
  useTranslation,
  type WeaverseCollection,
} from "@weaverse/hydrogen/react-router";
import type { RefObject } from "react";
import type { ProductCardFragment } from "storefront-api.generated";
import { buttonVariants } from "~/components/button";
import { Image } from "~/components/image";
import { Link } from "~/components/link";
import { ProductCard } from "~/components/product/product-card";
import { PRODUCT_CARD_FRAGMENT } from "~/graphql/fragments";
import { useRootLoaderData } from "~/root";
import { CACHE_DEFAULT } from "~/utils/cache";
import { cn } from "~/utils/cn";
import { DEFAULT_LOCALE } from "~/utils/const";
import { getImageLoadingPriority } from "~/utils/image";
import { formatCurrency } from "~/utils/locale";
import { unwrapStorefront } from "~/utils/storefront";

type ProductGridListData = {
  collection?: WeaverseCollection;
  showCollectionTitle: boolean;
  showCount: boolean;
  showRating: boolean;
  showProductBadge: boolean;
  collectionEyebrow: string;
  collectionHeading: string;
  collectionButtonText: string;
};

interface CollectionData {
  id: string;
  title: string;
  handle: string;
  image: Partial<ShopifyImage> | null;
  products: { nodes: ProductCardFragment[] };
  productCountProbe?: { nodes: { id: string }[] };
}

interface ProductGridListProps
  extends
    WeaverseComponentProps<Awaited<ReturnType<typeof loader>>>,
    ProductGridListData {}

const PRODUCT_GRID_QUERY = gql(
  `
  query ProductGridCollection(
    $country: CountryCode
    $language: LanguageCode
    $handle: String!
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      id
      title
      handle
      image { id altText width height url }
      products(first: 4) {
        nodes { ...ProductCard }
      }
      productCountProbe: products(first: 17) {
        nodes { id }
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

export const loader = async ({
  data,
  weaverse,
}: WeaverseComponentLoaderArgs<ProductGridListData>) => {
  if (!data?.collection?.handle?.trim()) {
    return null;
  }

  const result = unwrapStorefront<{
    collection: CollectionData | null;
  }>(
    await weaverse.storefront.graphql(PRODUCT_GRID_QUERY, {
      variables: { handle: data.collection.handle },
      cache: CACHE_DEFAULT,
    }),
  );

  return result;
};

function ProductPlaceholder() {
  const { t } = useTranslation();
  const locale = useRootLoaderData()?.selectedLocale ?? DEFAULT_LOCALE;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-(--border-radius-lg) bg-background-subtle-2">
        <Image
          data={{
            url: IMAGES_PLACEHOLDERS.product_1,
            altText: t("product.exampleTitle"),
          }}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="grid gap-1">
        <p className="text-sm text-text-subtle">{t("product.exampleVendor")}</p>
        <p className="font-heading text-lg font-medium">
          {t("product.exampleTitle")}
        </p>
        <p className="text-sm">{formatCurrency(0, locale)}</p>
      </div>
    </div>
  );
}

export default function ProductGridList({
  ref,
  ...props
}: ProductGridListProps & { ref?: RefObject<HTMLDivElement | null> }) {
  const { t } = useTranslation();
  const {
    loaderData,
    showCollectionTitle,
    showCount,
    showRating,
    showProductBadge,
    collectionEyebrow,
    collectionHeading,
    collectionButtonText,
    ...rest
  } = props;
  const collection = loaderData?.collection;
  const products = collection?.products.nodes ?? [];
  const productCountProbe = collection?.productCountProbe?.nodes ?? products;
  const collectionImage = collection?.image ?? {
    url: IMAGES_PLACEHOLDERS.collection_1,
    altText: t("collection.image"),
    width: 1000,
    height: 1400,
  };
  const collectionTitle = collection?.title ?? t("product.newArrivals");
  const collectionHandle = collection?.handle ?? "";
  const visibleCount = collection ? Math.min(4, products.length) : 4;
  const totalCount = collection ? Math.min(productCountProbe.length, 16) : 16;
  const hasMoreProducts = productCountProbe.length > 16;

  return (
    <div
      ref={ref}
      {...rest}
      className="order-2 flex max-w-page flex-col gap-10 lg:gap-12"
    >
      <div className="grid w-full items-stretch gap-6 md:grid-cols-2">
        <Link
          to={collectionHandle ? `/collections/${collectionHandle}` : "#"}
          className="group relative min-h-[30rem] overflow-hidden rounded-2xl bg-background-subtle-2 lg:min-h-full"
          aria-label={t("navigation.viewCollection", {
            collection: collectionTitle,
          })}
          data-motion="fade-up"
        >
          <Image
            data={collectionImage}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            sizes="(min-width: 64em) 50vw, 100vw"
          />
          <div className="absolute inset-0 bg-black/20" />
          {showCollectionTitle && (
            <div className="absolute inset-0 flex flex-col gap-5 items-center justify-center p-6 text-center text-text-inverse lg:p-10">
              <div className="flex flex-col gap-1">
                {collectionEyebrow && (
                  <p className="text-center font-heading text-xl leading-[150%] font-normal tracking-[-0.2px] text-text-inverse">
                    {collectionEyebrow}
                  </p>
                )}
                <h3 className="max-w-md text-center font-heading leading-[110%] font-normal text-text-inverse">
                  {collectionHeading || collectionTitle}
                </h3>
              </div>

              {collectionButtonText && (
                <span
                  className={cn(
                    buttonVariants({ variant: "secondary" }),
                    "gap-3 transition-all! duration-300",
                  )}
                >
                  {collectionButtonText}
                </span>
              )}
            </div>
          )}
        </Link>

        <div className="flex min-w-0 flex-col justify-center">
          <div className="grid grid-cols-2 gap-4 lg:gap-6">
            {products.length
              ? products.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    collection={{
                      title: collectionTitle,
                      handle: collectionHandle,
                    }}
                    loading={getImageLoadingPriority(index)}
                    showBadge={showProductBadge}
                    showStar={showRating}
                  />
                ))
              : Array.from({ length: 4 }, (_, index) => (
                  <ProductPlaceholder key={index} />
                ))}
          </div>
        </div>
      </div>

      {showCount && (
        <p className="text-center text-sm font-medium text-text-subtle">
          {visibleCount} <span aria-hidden="true">/</span> {totalCount}
          {hasMoreProducts && "+"}
        </p>
      )}
    </div>
  );
}

export const schema = createSchema({
  type: "product-grid--list",
  title: "Product grid list",
  limit: 1,
  settings: [
    {
      group: "Products",
      inputs: [
        {
          type: "collection",
          name: "collection",
          label: "Collection",
          helpText:
            "Select one collection. Its first 4 products are shown in the grid.",
        },
        {
          type: "text",
          name: "collectionEyebrow",
          label: "Collection subheading",
          defaultValue: "Collection label",
        },
        {
          type: "text",
          name: "collectionHeading",
          label: "Collection heading",
          placeholder: "Uses the collection title when empty",
        },
        {
          type: "text",
          name: "collectionButtonText",
          label: "Collection button",
          defaultValue: "Shop collection",
        },
        {
          type: "switch",
          name: "showCollectionTitle",
          label: "Show collection title",
          defaultValue: true,
        },
        {
          type: "switch",
          name: "showProductBadge",
          label: "Show product badge",
          defaultValue: true,
        },
        {
          type: "switch",
          name: "showRating",
          label: "Show product ratings",
          helpText:
            "Uses the product's reviews.rating and reviews.rating_count metafields.",
          defaultValue: true,
        },
        {
          type: "switch",
          name: "showCount",
          label: "Show product count",
          helpText:
            "Shows visible products / total products, such as 4 / 16 or 4 / 16+.",
          defaultValue: true,
        },
      ],
    },
  ],
});
