import { createSchema } from "@weaverse/hydrogen/react-router";
import type { RefObject } from "react";
import {
  Section,
  type SectionProps,
  sectionInspector,
} from "~/components/section";

type ProductPlacementProps = SectionProps;

const ProductPlacement = ({
  ref,
  ...props
}: ProductPlacementProps & { ref?: RefObject<HTMLElement | null> }) => {
  let { children, ...rest } = props;
  return (
    <Section ref={ref} {...rest}>
      {children}
    </Section>
  );
};

export default ProductPlacement;

export const schema = createSchema({
  type: "product-placement",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-product-placement.v1.webp?v=1798171404",
  title: "Product placement",
  settings: sectionInspector,
  childTypes: [
    "subheading",
    "heading",
    "paragraph",
    "product-placement--items",
  ],
  presets: {
    children: [
      {
        type: "heading",
        content: "Product showcase",
      },
      {
        type: "product-placement--items",
      },
    ],
  },
});
