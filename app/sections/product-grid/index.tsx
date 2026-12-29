import { createSchema } from "@weaverse/hydrogen/react-router";
import type { RefObject } from "react";
import { backgroundInputs } from "~/components/background-image";
import { layoutInputs, Section, type SectionProps } from "~/components/section";

type ProductGridData = SectionProps;

export default function ProductGrid({
  ref,
  ...props
}: ProductGridData & { ref?: RefObject<HTMLElement | null> }) {
  const { children, gap, ...rest } = props;
  return (
    <Section
      ref={ref}
      {...rest}
      gap={0}
      className="px-5 py-20 lg:px-0 bg-background-basic"
    >
      <div
        className="mx-auto flex w-full max-w-page flex-col gap-10 md:gap-(--section-gap)"
        style={
          {
            "--section-gap": typeof gap === "number" ? `${gap}px` : "10px",
          } as React.CSSProperties
        }
      >
        {children}
      </div>
    </Section>
  );
}

export const schema = createSchema({
  type: "product-grid",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-product-grid.v1.webp?v=1798171403",
  title: "Product grid",
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs.filter(
        (input) =>
          input.name !== "verticalPadding" && input.name !== "borderRadius",
      ),
    },
    {
      group: "Background",
      inputs: backgroundInputs.filter(
        (input) => input.name === "backgroundColor",
      ),
    },
  ],
  childTypes: ["heading", "product-grid--list"],
  presets: {
    children: [
      { type: "heading", content: "Featured products" },
      { type: "product-grid--list" },
    ],
  },
});
