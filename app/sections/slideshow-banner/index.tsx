import {
  createSchema,
  type WeaverseComponentProps,
  IMAGES_PLACEHOLDERS,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";
import type { RefObject } from "react";
import {
  A11y,
  Autoplay,
  EffectFade,
  Navigation,
  Pagination,
} from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { useAnimation } from "~/hooks/use-animation";
import type { SlideshowArrowsProps } from "./arrows";
import { Arrows } from "./arrows";
import type { SlideshowDotsProps } from "./dots";
import { Dots } from "./dots";

let variants = cva("group [&_.swiper]:h-full", {
  variants: {
    height: {
      small: "h-[40vh] lg:h-[50vh]",
      medium: "h-[50vh] lg:h-[60vh]",
      large: "h-[70vh] lg:h-[80vh]",
      full: "h-screen",
    },
  },
  defaultVariants: {
    height: "large",
  },
});

export interface SlideshowProps
  extends
    VariantProps<typeof variants>,
    SlideshowArrowsProps,
    Omit<SlideshowDotsProps, "dotsPosition">,
    WeaverseComponentProps {
  showArrows: boolean;
  showDots: boolean;
  dotsPosition: "top" | "bottom" | "left" | "right";
  dotsColor: "light" | "dark";
  loop: boolean;
  autoRotate: boolean;
  changeSlidesEvery: number;
}

let Slideshow = ({
  ref,
  ...props
}: SlideshowProps & { ref?: RefObject<HTMLDivElement | null> }) => {
  const { t } = useTranslation();
  let {
    height,
    showArrows,
    arrowsIcon,
    iconSize,
    showArrowsOnHover,
    arrowsColor,
    arrowsShape,
    showDots = true,
    dotsPosition,
    dotsColor,
    loop,
    autoRotate,
    changeSlidesEvery,
    children = [],
    ...rest
  } = props;
  const [scope] = useAnimation(ref);

  let id = rest["data-wv-id"];
  let key = `slideshow-${id}-${loop}-${autoRotate}-${changeSlidesEvery}`;
  let progressPosition: "top" | "bottom" =
    dotsPosition === "top" ? "top" : "bottom";

  return (
    <section key={key} ref={scope} {...rest} className={variants({ height })}>
      <Swiper
        effect="fade"
        loop={loop}
        autoplay={autoRotate ? { delay: changeSlidesEvery * 1000 } : false}
        a11y={{
          paginationBulletMessage: t("carousel.goToSlide", {
            index: "{{index}}",
          }),
        }}
        navigation={
          showArrows && {
            nextEl: ".slideshow-arrow-next",
            prevEl: ".slideshow-arrow-prev",
          }
        }
        pagination={
          showDots && {
            el: ".slideshow-dots",
            clickable: true,
            bulletElement: "button",
            bulletClass: "dot",
            bulletActiveClass: "active",
          }
        }
        modules={[
          A11y,
          EffectFade,
          autoRotate ? Autoplay : null,
          showArrows ? Navigation : null,
          showDots ? Pagination : null,
        ].filter(Boolean)}
      >
        {children.map((child, idx) => (
          <SwiperSlide key={idx} className="bg-white">
            {child}
          </SwiperSlide>
        ))}
        {showArrows && <Arrows {...props} />}
        {showDots && <Dots {...props} dotsPosition={progressPosition} />}
      </Swiper>
    </section>
  );
};

export default Slideshow;

export const schema = createSchema({
  title: "Slideshow",
  type: "slide-show-banner",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-slide-show-banner.v1.webp?v=1798171404",
  childTypes: ["slideshowbanner--slide"],
  settings: [
    {
      group: "Slideshow",
      inputs: [
        {
          type: "select",
          name: "height",
          label: "Section height",
          configs: {
            options: [
              { value: "small", label: "Small" },
              { value: "medium", label: "Medium" },
              { value: "large", label: "Large" },
              { value: "full", label: "Fullscreen" },
            ],
          },
          defaultValue: "large",
        },
        {
          type: "switch",
          label: "Auto-rotate slides",
          name: "autoRotate",
          defaultValue: true,
        },
        {
          type: "range",
          label: "Change slides every",
          name: "changeSlidesEvery",
          configs: {
            min: 3,
            max: 9,
            step: 1,
            unit: "s",
          },
          defaultValue: 5,
          condition: "autoRotate.eq.true",
          helpText: "Auto-rotate is disabled inside Weaverse Studio.",
        },
        {
          type: "switch",
          label: "Loop",
          name: "loop",
          defaultValue: true,
        },
      ],
    },
    {
      group: "Navigation & Controls",
      inputs: [
        {
          type: "heading",
          label: "Arrows",
        },
        {
          type: "switch",
          label: "Show arrows",
          name: "showArrows",
          defaultValue: false,
        },
        {
          type: "select",
          label: "Arrow icon",
          name: "arrowsIcon",
          configs: {
            options: [
              { value: "caret", label: "Caret" },
              { value: "arrow", label: "Arrow" },
            ],
          },
          defaultValue: "arrow",
          condition: "showArrows.eq.true",
        },
        {
          type: "range",
          label: "Icon size",
          name: "iconSize",
          configs: {
            min: 16,
            max: 40,
            step: 2,
          },
          defaultValue: 20,
          condition: "showArrows.eq.true",
        },
        {
          type: "switch",
          label: "Show arrows on hover",
          name: "showArrowsOnHover",
          defaultValue: true,
          condition: "showArrows.eq.true",
        },
        {
          type: "select",
          label: "Arrows color",
          name: "arrowsColor",
          configs: {
            options: [
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ],
          },
          defaultValue: "light",
          condition: "showArrows.eq.true",
        },
        {
          type: "toggle-group",
          label: "Arrows shape",
          name: "arrowsShape",
          configs: {
            options: [
              { value: "rounded", label: "Rounded", icon: "squircle" },
              { value: "circle", label: "Circle", icon: "circle" },
              { value: "square", label: "Square", icon: "square" },
            ],
          },
          defaultValue: "rounded",
          condition: "showArrows.eq.true",
        },

        {
          type: "heading",
          label: "Progress",
        },
        {
          type: "switch",
          label: "Show progress",
          name: "showDots",
          defaultValue: true,
        },
        {
          type: "select",
          label: "Progress position",
          name: "dotsPosition",
          configs: {
            options: [
              { value: "top", label: "Top" },
              { value: "bottom", label: "Bottom" },
            ],
          },
          defaultValue: "bottom",
          condition: "showDots.eq.true",
        },
        {
          type: "select",
          label: "Progress color",
          name: "dotsColor",
          configs: {
            options: [
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ],
          },
          defaultValue: "light",
          condition: "showDots.eq.true",
        },
      ],
    },
  ],
  presets: {
    children: [
      {
        type: "slideshowbanner--slide",
        verticalPadding: "large",
        contentPosition: "center center",
        backgroundImage: IMAGES_PLACEHOLDERS.banner_1,
        backgroundFit: "cover",
        enableOverlay: true,
        overlayOpacity: 50,
        children: [
          {
            type: "subheading",
            content: "Slideshow subheading",
            color: "#fff",
          },
          {
            type: "heading",
            content: "Slideshow heading",
            color: "#fff",
            size: "scale",
            minSize: 16,
            maxSize: 56,
          },
          {
            type: "paragraph",
            content: "Add a description for this slide.",
            color: "#fff",
          },
          {
            type: "button",
            content: "Shop collection",
            variant: "primary",
            buttonStyle: "custom",
            backgroundColor: "#00000000",
            textColor: "#fff",
            borderColor: "#fff",
            backgroundColorHover: "#fff",
            textColorHover: "#000",
            borderColorHover: "#fff",
          },
        ],
      },
      {
        type: "slideshowbanner--slide",
        verticalPadding: "large",
        contentPosition: "center center",
        backgroundImage: IMAGES_PLACEHOLDERS.banner_2,
        backgroundFit: "cover",
        enableOverlay: true,
        overlayOpacity: 50,
        children: [
          {
            type: "subheading",
            content: "Slideshow subheading",
            color: "#fff",
          },
          {
            type: "heading",
            content: "Slideshow heading",
            color: "#fff",
            size: "scale",
            minSize: 16,
            maxSize: 56,
          },
          {
            type: "paragraph",
            content: "Add a description for this slide.",
            color: "#fff",
          },
          {
            type: "button",
            content: "Shop collection",
            buttonStyle: "custom",
            backgroundColor: "#00000000",
            textColor: "#fff",
            borderColor: "#fff",
            backgroundColorHover: "#fff",
            textColorHover: "#000",
            borderColorHover: "#fff",
          },
        ],
      },
    ],
  },
});
