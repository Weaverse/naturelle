import { createSchema } from "@weaverse/hydrogen/react-router";
import type { RefObject } from "react";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import { useWeaverseStudioCheck } from "~/hooks/use-weaverse-studio-check";
import { useRootLoaderData } from "~/root";

type JudgemeReviewProps = SectionProps;
const JudgemeReviewSection = ({
  ref,
  ...props
}: JudgemeReviewProps & { ref?: RefObject<HTMLElement | null> }) => {
  let { children, ...rest } = props;
  const isDesignMode = useWeaverseStudioCheck();
  const judgeMeConfigured = Boolean(useRootLoaderData()?.integrations?.judgeMe);

  if (!judgeMeConfigured && !isDesignMode) {
    return null;
  }

  return (
    <Section ref={ref} {...rest} overflow="unset">
      {judgeMeConfigured ? (
        children
      ) : (
        <div className="rounded-lg border border-border-subtle border-dashed bg-background-basic px-6 py-12 text-center text-text">
          <p className="font-heading text-xl uppercase">Judge.me reviews</p>
          <p className="mt-2 text-text-subtle text-sm">
            Configure Judge.me private token
          </p>
        </div>
      )}
    </Section>
  );
};

export default JudgemeReviewSection;

export const schema = createSchema({
  type: "judgeme-reviews",
  title: "Judgeme Reviews",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-judgeme-reviews.v1.webp?v=1798452308",
  limit: 1,
  enabled: ({ page }) => page.type === "PRODUCT",
  settings: [
    {
      group: "Layout",
      inputs: layoutInputs.filter((inp) => inp.name !== "borderRadius"),
    },
  ],
  childTypes: ["heading", "paragraph", "judgeme-review--index"],
  presets: {
    children: [
      {
        type: "heading",
        content: "What our customers say",
      },
      {
        type: "judgeme-review--index",
      },
    ],
  },
});
