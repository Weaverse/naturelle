import { createSchema } from "@weaverse/hydrogen/react-router";
import type { RefObject } from "react";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import { cn } from "~/utils/cn";

type FeaturedProductsData = SectionProps;

const FeaturedProducts = ({
  ref,
  ...props
}: FeaturedProductsData & { ref?: RefObject<HTMLElement | null> }) => {
  let { children, className, containerClassName, style, ...rest } = props;

  return (
    <Section
      ref={ref}
      {...rest}
      overflow="unset"
      className={cn(className, "max-sm:px-5")}
      containerClassName={cn(containerClassName, "max-sm:space-y-10")}
      style={{
        ...style,
        backgroundColor: "var(--color-background-basic)",
      }}
    >
      {children}
    </Section>
  );
};

export default FeaturedProducts;

export const schema = createSchema({
  type: "featured-products",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-featured-products.v1.webp?v=1798171403",
  title: "Featured products",
  settings: [{ group: "Layout", inputs: layoutInputs }],
  childTypes: ["heading", "featured-products--list"],
  presets: {
    children: [
      {
        type: "heading",
        content: "Featured products",
      },
      {
        type: "featured-products--list",
      },
    ],
  },
});
