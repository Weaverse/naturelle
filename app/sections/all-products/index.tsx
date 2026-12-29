import { createSchema, useTranslation } from "@weaverse/hydrogen/react-router";
import { Children } from "react";
import { useLoaderData } from "react-router";
import type { AllProductsQuery } from "storefront-api.generated";
import { Button } from "~/components/button";
import { Grid } from "~/components/grid";
import { Pagination } from "~/components/pagination";
import { ProductCard } from "~/components/product/product-card";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import { cn } from "~/utils/cn";
import { getImageLoadingPriority } from "~/utils/image";

interface AllProductsProps extends SectionProps {
  heading: string;
  ref?: React.Ref<HTMLElement>;
}

export default function AllProducts(props: AllProductsProps) {
  const { t } = useTranslation();
  const { ref, heading, children, className, ...rest } = props;
  const { products } = useLoaderData<AllProductsQuery>();

  return (
    <Section
      ref={ref}
      {...rest}
      className={cn(className, "bg-background-basic")}
    >
      {Boolean(Children.count(children)) && <div>{children}</div>}
      <Pagination connection={products}>
        {({ nodes, isLoading, NextLink, PreviousLink }) => {
          const itemsMarkup = nodes.map((product, i) => (
            <ProductCard
              enableQuickView
              key={product.id}
              product={product}
              loading={getImageLoadingPriority(i)}
              showVendor
            />
          ));

          return (
            <div className="flex flex-col items-center justify-center gap-11">
              <Button as={PreviousLink} variant="outline">
                <span className="font-heading font-light">
                  {isLoading ? t("system.loading") : t("search.loadPrevious")}
                </span>
              </Button>
              <Grid
                className="gap-y-10!"
                layout="products"
                data-test="product-grid"
              >
                {itemsMarkup}
              </Grid>
              <Button as={NextLink} variant="outline">
                <span className="font-heading font-light">
                  {isLoading ? t("system.loading") : t("actions.showMore")}
                </span>
              </Button>
            </div>
          );
        }}
      </Pagination>
    </Section>
  );
}

export const schema = createSchema({
  type: "all-products",
  title: "All products",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-all-products.v1.webp?v=1798452308",
  limit: 1,
  enabled: ({ page }) => page.type === "ALL_PRODUCTS",
  settings: [
    {
      group: "All products",
      inputs: layoutInputs.filter(({ name }) => name !== "borderRadius"),
    },
  ],
  childTypes: ["heading"],
  presets: {
    children: [
      {
        type: "heading",
        content: "All products",
      },
    ],
  },
});
