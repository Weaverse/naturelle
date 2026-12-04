import { MagnifyingGlassPlus } from "@phosphor-icons/react";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MediaFragment } from "storefront-api.generated";
import { FreeMode, Pagination, Thumbs } from "swiper/modules";
import { Swiper, type SwiperClass, SwiperSlide } from "swiper/react";
import { Image } from "~/components/image";
import { cn } from "~/utils/cn";
import { ZoomModal } from "./media-zoom";

interface ProductMediaProps {
  selectedVariant: any;
  media: MediaFragment[];
  showThumbnails: boolean;
  imageAspectRatio: string;
  spacing?: number;
  showSlideCounter: boolean;
  direction?: "horizontal" | "vertical";
  enableZoom?: boolean;
  showPagination?: boolean;
  thumbnailLayout?: "swiper" | "strip";
  imageFit?: "cover" | "contain";
}

export function ProductMedia(props: ProductMediaProps) {
  const { t } = useTranslation();
  const fallbackAlt = t("product.image");
  let {
    selectedVariant,
    showThumbnails,
    media: _media,
    imageAspectRatio,
    spacing = 10,
    showSlideCounter,
    direction = "horizontal",
    enableZoom,
    showPagination = true,
    thumbnailLayout = "swiper",
    imageFit = "cover",
  } = props;

  const media = useMemo(
    () => _media.filter((med) => med.__typename === "MediaImage"),
    [_media],
  );
  const useStripThumbnails =
    showThumbnails && thumbnailLayout === "strip" && media.length > 1;
  const useSwiperThumbnails = showThumbnails && thumbnailLayout === "swiper";
  const usePagination = showPagination && !showThumbnails;
  let [swiper, setSwiper] = useState<SwiperClass | null>(null);
  let [thumbsSwiper, setThumbsSwiper] = useState<SwiperClass | null>(null);
  let [zoomMediaId, setZoomMediaId] = useState<string | null>(null);
  let [zoomModalOpen, setZoomModalOpen] = useState(false);
  let [currentIndex, setCurrentIndex] = useState(0);
  const previousVariantId = useRef(selectedVariant?.id);

  useEffect(() => {
    if (!selectedVariant || !swiper) {
      return;
    }

    const variantChanged = previousVariantId.current !== selectedVariant.id;
    previousVariantId.current = selectedVariant.id;

    if (!variantChanged) {
      return;
    }

    const index = getSelectedVariantMediaIndex(media, selectedVariant);
    if (index >= 0 && index !== swiper.realIndex) {
      slideToMedia(swiper, index);
    }
  }, [media, selectedVariant, swiper]);

  return (
    <div className="min-w-0 overflow-hidden product-media-slider">
      <div
        className={clsx(
          "flex min-w-0 gap-4 overflow-hidden [--thumbs-width:0px]",
          direction === "horizontal" ? "flex-col" : "flex-row-reverse",
          useSwiperThumbnails && "md:[--thumbs-width:8rem]",
        )}
      >
        <div
          data-motion="zoom-in"
          className={clsx(
            "relative",
            direction === "vertical" &&
              "w-[calc(100%-var(--thumbs-width,0px))] h-full",
          )}
        >
          <Swiper
            loop={true}
            modules={[
              ...(usePagination ? [Pagination] : []),
              ...(useSwiperThumbnails ? [Thumbs] : []),
            ]}
            pagination={usePagination ? { type: "bullets" } : false}
            spaceBetween={10}
            thumbs={useSwiperThumbnails ? { swiper: thumbsSwiper } : undefined}
            onSwiper={setSwiper}
            onSlideChange={(slider) => setCurrentIndex(slider.realIndex)}
            className={cn(
              "vt-product-image max-w-full",
              usePagination &&
                "pb-5! md:pb-0! md:[&_.swiper-pagination-bullets]:hidden",
            )}
            style={
              usePagination
                ? ({
                    "--swiper-pagination-bottom": "-6px",
                    "--swiper-pagination-color": "var(--color-text-primary)",
                  } as React.CSSProperties)
                : undefined
            }
          >
            {media.map((med, i) => {
              let image = getMediaImage(med, fallbackAlt);
              return (
                <SwiperSlide key={med.id}>
                  <Image
                    data={image}
                    loading={i === 0 ? "eager" : "lazy"}
                    aspectRatio={
                      imageFit === "contain" ? undefined : imageAspectRatio
                    }
                    className={cn(
                      "fadeIn h-auto w-full rounded-2xl",
                      imageFit === "contain" && "h-full bg-background-basic",
                    )}
                    imageClassName={
                      imageFit === "contain" ? "object-contain" : "object-cover"
                    }
                    sizes="auto"
                  />
                  {enableZoom && (
                    <button
                      type="button"
                      className={clsx(
                        "absolute top-2 right-2 md:right-6 md:top-6",
                        "p-2 text-center border border-transparent rounded-full",
                        "transition-all duration-200",
                        "text-gray-900 bg-background hover:bg-[#2e6a53] hover:text-white",
                      )}
                      onClick={() => {
                        setZoomMediaId(med.id);
                        setZoomModalOpen(true);
                      }}
                    >
                      <MagnifyingGlassPlus className="w-5 h-5" />
                    </button>
                  )}
                </SwiperSlide>
              );
            })}
          </Swiper>
          {showSlideCounter && (
            <span
              className={cn(
                "absolute right-2 z-10 font-heading text-sm text-text-primary sm:text-base",
                usePagination ? "bottom-7 sm:bottom-5" : "bottom-2",
              )}
            >
              {currentIndex + 1}/{media.length}
            </span>
          )}
        </div>
        {useStripThumbnails && (
          <div className="min-w-0 w-full">
            <div
              className="flex overflow-x-auto overscroll-x-contain touch-pan-x pb-0.5 [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden"
              style={{ gap: spacing }}
            >
              {media.map((med, i) => {
                const isActive = currentIndex === i;
                return (
                  <button
                    key={med.id}
                    type="button"
                    aria-label={t("product.viewImage", { number: i + 1 })}
                    aria-pressed={isActive}
                    className={cn(
                      "size-16 shrink-0 overflow-hidden rounded-2xl border p-0 transition-colors sm:size-[100px]",
                      isActive
                        ? "border-border/60"
                        : "border-transparent hover:border-border-subtle",
                    )}
                    onClick={() => slideToMedia(swiper, i)}
                  >
                    <Image
                      data={getMediaImage(med, fallbackAlt)}
                      loading={i === 0 ? "eager" : "lazy"}
                      className="h-full w-full rounded-[15px] object-cover"
                      aspectRatio={imageAspectRatio}
                      sizes="100px"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {useSwiperThumbnails && (
          <>
            <div className="min-w-0 w-full sm:hidden">
              <div className="flex gap-2 overflow-x-auto overscroll-x-contain touch-pan-x pb-0.5 [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden">
                {media.map((med, i) => {
                  const isActive = currentIndex === i;
                  return (
                    <button
                      key={med.id}
                      type="button"
                      aria-label={t("product.viewImage", { number: i + 1 })}
                      aria-pressed={isActive}
                      className={cn(
                        "size-16 shrink-0 overflow-hidden rounded-2xl border p-0 transition-colors",
                        isActive
                          ? "border-border/60"
                          : "border-transparent hover:border-border-subtle",
                      )}
                      onClick={() => slideToMedia(swiper, i)}
                    >
                      <Image
                        data={getMediaImage(med, fallbackAlt)}
                        loading={i === 0 ? "eager" : "lazy"}
                        className="h-full w-full rounded-[15px] object-cover"
                        aspectRatio={imageAspectRatio}
                        sizes="64px"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
            <div
              className={clsx(
                "hidden min-w-0 sm:block",
                direction === "vertical" &&
                  "relative self-stretch w-[calc(var(--thumbs-width,0px)-1rem)]",
              )}
            >
              <Swiper
                onSwiper={setThumbsSwiper}
                loop={false}
                rewind
                direction={direction}
                spaceBetween={spacing}
                freeMode={true}
                slidesPerView={"auto"}
                modules={[FreeMode, Thumbs]}
                watchSlidesProgress={true}
                data-motion="fade-up"
                className={cn(
                  "h-full w-full overflow-hidden",
                  direction === "vertical" && "absolute! inset-0",
                )}
              >
                {media.map((med, i) => (
                  <SwiperSlide
                    key={med.id}
                    className={cn(
                      "h-fit! w-fit! cursor-pointer rounded-2xl border border-transparent p-0 transition-colors",
                      "[&.swiper-slide-thumb-active]:border-border/60",
                    )}
                  >
                    <Image
                      data={getMediaImage(med, fallbackAlt)}
                      loading={i === 0 ? "eager" : "lazy"}
                      className="fadeIn size-[100px]! rounded-[15px] object-cover shadow-md"
                      aspectRatio={imageAspectRatio}
                      sizes="auto"
                    />
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          </>
        )}
      </div>
      {enableZoom && (
        <ZoomModal
          media={media}
          zoomMediaId={zoomMediaId ?? ""}
          setZoomMediaId={setZoomMediaId}
          open={zoomModalOpen}
          onOpenChange={setZoomModalOpen}
        />
      )}
    </div>
  );
}

function getMediaImage(med: MediaFragment, fallbackAlt: string) {
  return {
    ...getMediaImageData(med),
    altText: med.alt || fallbackAlt,
  };
}

function getMediaImageData(med: MediaFragment) {
  return "image" in med ? med.image : undefined;
}

function slideToMedia(swiper: SwiperClass | null, index: number) {
  if (!swiper) {
    return;
  }
  if (swiper.params.loop) {
    swiper.slideToLoop(index);
  } else {
    swiper.slideTo(index);
  }
}

function getSelectedVariantMediaIndex(
  media: MediaFragment[],
  selectedVariant: any,
) {
  if (!selectedVariant) {
    return 0;
  }
  const variantImageId = selectedVariant.image?.id;
  const variantImageUrl = selectedVariant.image?.url;
  const byId = media.findIndex((med) => {
    const image = getMediaImageData(med);
    return image?.id && image.id === variantImageId;
  });
  if (byId >= 0) {
    return byId;
  }
  return media.findIndex(
    (med) =>
      imageUrlsMatch(getMediaImageData(med)?.url, variantImageUrl) ||
      imageUrlsMatch(med.previewImage?.url, variantImageUrl),
  );
}

function imageUrlsMatch(left?: string | null, right?: string | null) {
  if (!left || !right) {
    return false;
  }
  if (left === right) {
    return true;
  }
  return left.split("?")[0] === right.split("?")[0];
}
