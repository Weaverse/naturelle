import type { WeaverseComponentProps } from "@weaverse/hydrogen/react-router";
import { createSchema } from "@weaverse/hydrogen/react-router";
import { cva, type VariantProps } from "class-variance-authority";
import type { CSSProperties, RefObject } from "react";
import { cn } from "~/utils/cn";

let variants = cva("", {
  variants: {
    width: {
      full: "w-full",
      fixed: "container mx-auto w-full",
    },
  },
});

export interface ScrollingProps
  extends VariantProps<typeof variants>, WeaverseComponentProps {
  content: string;
  textSize?: string;
  textColor?: string;
  borderColor?: string;
  backgroundColor?: string;
  scrollWidth?: "full" | "fixed";
  verticalPadding?: number;
  verticalMargin?: number;
  speed?: number;
  gap?: number;
  visibleOnMobile?: boolean;
}

const ScrollingText = ({
  ref,
  ...props
}: ScrollingProps & { ref?: RefObject<HTMLElement | null> }) => {
  let {
    content,
    textSize,
    textColor,
    borderColor,
    backgroundColor,
    scrollWidth,
    verticalPadding,
    verticalMargin,
    speed,
    gap,
    visibleOnMobile,
    ...rest
  } = props;

  let sectionStyle: CSSProperties = {
    "--text-color": textColor,
    "--border-color": borderColor,
    "--background-color": backgroundColor,
    "--vertical-padding": `${verticalPadding}px`,
    "--vertical-margin": `${verticalMargin}px`,
    "--speed": `${speed}s`,
    "--gap": `${gap}px`,
  } as CSSProperties;

  return (
    <section
      ref={ref}
      {...rest}
      style={sectionStyle}
      className={cn(
        "my-(--vertical-margin) flex items-center bg-(--background-color) px-6 py-(--vertical-padding)",
        "border-y-2 border-y-(--border-color)",
        "overflow-hidden",
        variants({ width: scrollWidth }),
        !visibleOnMobile && "hidden md:flex",
      )}
    >
      <ul className="inline-flex list-none">
        {Array.from({ length: 50 }).map((_, i) => (
          <li
            key={i}
            className="animate-scrollContent whitespace-nowrap font-heading font-medium text-(--text-color) pr-(--gap) uppercase"
            style={{
              animationDuration: `var(--speed)`,
              fontSize: `${textSize}px`,
            }}
          >
            {content}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ScrollingText;

export const schema = createSchema({
  type: "scrolling-text",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-scrolling-text.v1.webp?v=1798171404",
  title: "Scrolling Text",
  settings: [
    {
      group: "Scrolling Text",
      inputs: [
        {
          type: "switch",
          name: "visibleOnMobile",
          label: "Visible on mobile",
          defaultValue: true,
        },
        {
          type: "textarea",
          name: "content",
          label: "Text",
          defaultValue: "Add scrolling announcement text.",
        },
        {
          type: "toggle-group",
          label: "Text size",
          name: "textSize",
          configs: {
            options: [
              { label: "S", value: "16" },
              { label: "M", value: "18" },
              { label: "L", value: "20" },
            ],
          },
          defaultValue: "16",
        },
        {
          type: "color",
          name: "textColor",
          label: "Text color",
          defaultValue: "#CF9D71",
        },
        {
          type: "color",
          name: "borderColor",
          label: "Border color",
          defaultValue: "#443E40",
        },
        {
          type: "color",
          name: "backgroundColor",
          label: "Background color",
          defaultValue: "#D2EDE2",
        },
        {
          type: "select",
          name: "scrollWidth",
          label: "Content width",
          configs: {
            options: [
              { value: "full", label: "Full page" },
              { value: "fixed", label: "Fixed" },
            ],
          },
          defaultValue: "full",
        },
        {
          type: "range",
          name: "verticalPadding",
          label: "Vertical padding",
          defaultValue: 10,
          configs: {
            min: 0,
            max: 30,
            step: 1,
            unit: "px",
          },
        },
        {
          type: "range",
          name: "verticalMargin",
          label: "Vertical margin",
          defaultValue: 0,
          configs: {
            min: 0,
            max: 30,
            step: 1,
            unit: "px",
          },
        },
        {
          type: "range",
          name: "speed",
          label: "Speed",
          defaultValue: 9,
          configs: {
            min: 0.1,
            max: 20,
            step: 0.1,
            unit: "s",
          },
        },
        {
          type: "range",
          name: "gap",
          label: "Gap",
          defaultValue: 10,
          configs: {
            min: 0,
            max: 100,
            step: 1,
            unit: "px",
          },
        },
      ],
    },
  ],
});
