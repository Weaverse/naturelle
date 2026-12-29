import {
  createSchema,
  type WeaverseComponentProps,
} from "@weaverse/hydrogen/react-router";
import type { RefObject } from "react";

const ContactHighlights = ({
  ref,
  children,
  className,
  ...rest
}: WeaverseComponentProps & { ref?: RefObject<HTMLElement | null> }) => {
  return (
    <section ref={ref} {...rest} className={className}>
      <div className="mx-auto w-full max-w-230 space-y-12 px-4 pt-10 pb-12 md:px-6 lg:px-0">
        {children}
      </div>
    </section>
  );
};

export default ContactHighlights;

export const schema = createSchema({
  type: "contact-highlights",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-contact-highlights.v1.webp?v=1798171404",
  title: "Contact highlights",
  enabled: ({ page }) => page.type === "PAGE",
  childTypes: ["heading", "contact-highlights--content"],
  presets: {
    children: [
      {
        type: "heading",
        content: "Highlights",
      },
      {
        type: "contact-highlights--content",
      },
    ],
  },
});
