import * as Accordion from "@radix-ui/react-accordion";
import { ShopifyImage as Image } from "~/components/shopify-image";
import {
  createSchema,
  IMAGES_PLACEHOLDERS,
  type WeaverseImage,
} from "@weaverse/hydrogen/react-router";
import type { CSSProperties, RefObject } from "react";
import { backgroundInputs } from "~/components/background-image";
import { Button } from "~/components/button";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import { cn } from "~/utils/cn";
import { sectionImage } from "~/utils/section-placeholder";

interface FaqsData {
  showImage?: boolean;
  image?: WeaverseImage;
  imageAlt?: string;
  imageBackgroundColor?: string;
  cardEyebrow?: string;
  cardHeading?: string;
  buttonText?: string;
  buttonLink?: string;
  heading?: string;
}

type FaqsProps = SectionProps & FaqsData;

export default function Faqs({
  ref,
  showImage = true,
  image,
  imageAlt,
  imageBackgroundColor,
  cardEyebrow = "Customer service",
  cardHeading = "Still need help?",
  buttonText = "Contact us",
  buttonLink = "/pages/contact",
  heading = "Frequently asked questions",
  gap = 24,
  style,
  children,
  ...rest
}: FaqsProps & { ref?: RefObject<HTMLElement | null> }) {
  return (
    <Section
      ref={ref}
      {...rest}
      width="full"
      gap={0}
      verticalPadding="none"
      containerClassName={cn(
        "mx-auto grid w-full items-stretch gap-(--faq-gap) py-20",
        showImage
          ? "max-w-page px-5 md:grid-cols-2 md:px-6 lg:px-40"
          : "max-w-180 px-5 md:px-0",
      )}
      style={
        {
          ...style,
          "--faq-gap": `${gap}px`,
          "--faq-content-padding": showImage ? "8px" : "16px",
        } as CSSProperties
      }
    >
      {showImage && (
        <div
          className="relative overflow-hidden rounded-2xl bg-(--faq-image-background)"
          style={
            {
              "--faq-image-background": imageBackgroundColor,
            } as CSSProperties
          }
        >
          <Image
            data={sectionImage(
              image,
              IMAGES_PLACEHOLDERS.image,
              imageAlt || "Customer service",
            )}
            alt={imageAlt || image?.altText || "Customer service"}
            className="absolute inset-0 h-full w-full object-cover"
            sizes="(min-width: 1024px) 42vw, 100vw"
          />
          <div className="absolute inset-0 bg-(--faq-image-background) opacity-30" />
          <div className="relative z-10 flex h-full min-h-[440px] flex-col items-center justify-center px-8 text-center text-text-inverse md:min-h-[560px] lg:min-h-[600px]">
            {cardEyebrow && (
              <p className="mb-4 text-center text-xl font-normal tracking-[-0.2px]">
                {cardEyebrow}
              </p>
            )}
            {cardHeading && (
              <p className="text-center font-heading text-[37px] leading-[110%]">
                {cardHeading}
              </p>
            )}
            {buttonText && (
              <Button
                as="a"
                to={buttonLink || "/pages/contact"}
                variant="secondary"
                className="mt-7"
              >
                {buttonText}
              </Button>
            )}
          </div>
        </div>
      )}

      <div
        className={cn(
          "flex w-full flex-col justify-start gap-6 overflow-hidden",
          showImage
            ? "pt-10 md:pt-20 lg:gap-10 lg:pl-16 lg:pr-10"
            : "mx-auto gap-4",
        )}
      >
        {heading && (
          <h2
            className={cn(
              "h3 font-normal text-text",
              !showImage && "text-center",
            )}
          >
            {heading}
          </h2>
        )}
        <Accordion.Root
          type="single"
          collapsible
          className="flex min-h-0 flex-col gap-4"
        >
          {children}
        </Accordion.Root>
      </div>
    </Section>
  );
}

export const schema = createSchema({
  type: "faqs",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-faqs.v1.webp?v=1798171404",
  title: "FAQs",
  settings: [
    {
      group: "Content",
      inputs: [
        {
          type: "switch",
          name: "showImage",
          label: "Show image",
          defaultValue: true,
        },
        { type: "image", name: "image", label: "Card image" },
        {
          type: "text",
          name: "imageAlt",
          label: "Image alt text",
          defaultValue: "Customer service",
        },
        {
          type: "color",
          name: "imageBackgroundColor",
          label: "Card image background and overlay",
          defaultValue: "#382E23",
        },
        {
          type: "text",
          name: "cardEyebrow",
          label: "Card eyebrow",
          defaultValue: "Customer service",
        },
        {
          type: "text",
          name: "cardHeading",
          label: "Card heading",
          defaultValue: "Still need help?",
        },
        {
          type: "text",
          name: "buttonText",
          label: "Button text",
          defaultValue: "Contact us",
        },
        {
          type: "url",
          name: "buttonLink",
          label: "Button link",
          defaultValue: "/pages/contact",
        },
        {
          type: "text",
          name: "heading",
          label: "FAQ heading",
          defaultValue: "Frequently asked questions",
        },
      ],
    },
    {
      group: "Layout",
      inputs: layoutInputs
        .filter(
          ({ name }) =>
            name !== "width" &&
            name !== "verticalPadding" &&
            name !== "borderRadius",
        )
        .map((input) =>
          input.name === "gap" ? { ...input, defaultValue: 24 } : input,
        ),
    },
    {
      group: "Background",
      inputs: backgroundInputs.filter(({ name }) => name === "backgroundColor"),
    },
  ],
  childTypes: ["faq--item"],
  presets: {
    image: IMAGES_PLACEHOLDERS.image,
    children: [
      {
        type: "faq--item",
        question: "Question 1",
        paragraph: "Add an answer to this frequently asked question.",
      },
      {
        type: "faq--item",
        question: "Question 2",
        paragraph: "Add an answer to this frequently asked question.",
      },
      {
        type: "faq--item",
        question: "Question 3",
        paragraph: "Add an answer to this frequently asked question.",
      },
      {
        type: "faq--item",
        question: "Question 4",
        paragraph: "Add an answer to this frequently asked question.",
      },
      {
        type: "faq--item",
        question: "Question 5",
        paragraph: "Add an answer to this frequently asked question.",
      },
    ],
  },
});
