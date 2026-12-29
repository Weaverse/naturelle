import type { WeaverseComponentProps } from "@weaverse/hydrogen/react-router";
import { createSchema } from "@weaverse/hydrogen/react-router";
import type { CSSProperties, RefObject } from "react";
import { EffectFade } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/effect-fade";
import clsx from "clsx";
import { useAnimation } from "~/hooks/use-animation";

interface SlidesProps extends WeaverseComponentProps {
  sectionHeight: number;
  width: string;
  showIcons: boolean;
}

let widthClasses: { [item: string]: string } = {
  full: "",
  fixed: "container",
};

const Slides = ({
  ref,
  ...props
}: SlidesProps & { ref?: RefObject<HTMLElement | null> }) => {
  let { sectionHeight, width, showIcons = true, children, ...rest } = props;
  const [scope] = useAnimation(ref);

  let sectionStyle: CSSProperties = {
    "--section-height": `${sectionHeight}px`,
  } as CSSProperties;

  return (
    <section
      ref={scope}
      {...rest}
      style={sectionStyle}
      className={clsx(
        "relative w-full px-5 py-10 md:min-h-(--section-height) md:px-6 lg:px-10",
        !showIcons && "[&_.slide-icon]:hidden",
        widthClasses[width],
      )}
    >
      <Swiper
        autoHeight={true}
        loop={true}
        slidesPerView={1}
        speed={700}
        preventInteractionOnTransition={true}
        className="mySwiper"
        effect="fade"
        fadeEffect={{
          crossFade: true,
        }}
        modules={[EffectFade]}
      >
        {children?.map((child, index) => (
          <SwiperSlide key={index}>{child}</SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
};

export default Slides;

export const schema = createSchema({
  type: "slides-index",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-slides-index.v1.webp?v=1798171403",
  title: "Slides",
  settings: [
    {
      group: "Slides",
      inputs: [
        {
          type: "range",
          name: "sectionHeight",
          label: "Section height",
          defaultValue: 450,
          configs: {
            min: 400,
            max: 700,
            step: 10,
            unit: "px",
          },
        },
        {
          type: "select",
          name: "width",
          label: "Content width",
          configs: {
            options: [
              { value: "full", label: "Full page" },
              { value: "fixed", label: "Fixed" },
            ],
          },
          defaultValue: "fixed",
        },
        {
          type: "switch",
          name: "showIcons",
          label: "Show icons",
          defaultValue: true,
        },
      ],
    },
  ],
  childTypes: ["slides-item"],
  presets: {
    children: [
      {
        type: "slides-item",
      },
    ],
  },
});
