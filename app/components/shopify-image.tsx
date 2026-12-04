import type { ComponentPropsWithRef } from "react";

export type ImageCrop = "center" | "top" | "bottom" | "left" | "right";

export type ShopifyImageProps = Omit<ComponentPropsWithRef<"img">, "src"> & {
  aspectRatio?: string;
  crop?: ImageCrop;
  data?: {
    url?: string | null;
    altText?: string | null;
    width?: number | null;
    height?: number | null;
  } | null;
  loader?: (options: {
    src?: string;
    width?: number;
    height?: number;
    crop?: ImageCrop;
  }) => string;
  src?: string;
  srcSetOptions?: {
    intervals: number;
    startingWidth: number;
    incrementSize: number;
    placeholderWidth: number;
  };
};

const DEFAULT_SRC_SET_OPTIONS = {
  intervals: 15,
  startingWidth: 200,
  incrementSize: 200,
  placeholderWidth: 100,
};

const SHOPIFY_IMAGE_HOSTS = ["cdn.shopify.com", "mock.shop"];

function isShopifyImageHost(hostname: string) {
  return SHOPIFY_IMAGE_HOSTS.some(
    (host) => hostname === host || hostname.endsWith(`.${host}`),
  );
}

export function shopifyImageUrl(
  source: string,
  options: { width?: number; height?: number; crop?: ImageCrop } = {},
) {
  let url: URL;
  try {
    url = new URL(source);
  } catch {
    return source;
  }
  if (!isShopifyImageHost(url.hostname)) {
    return source;
  }
  if (options.width) {
    url.searchParams.set("width", String(Math.round(options.width)));
  }
  if (options.height) {
    url.searchParams.set("height", String(Math.round(options.height)));
  }
  if (options.crop) {
    url.searchParams.set("crop", options.crop);
  }
  return url.toString();
}

function numericDimension(value: string | number | undefined) {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string" && /^\d+(?:\.\d+)?(?:px)?$/.test(value)) {
    return Number.parseFloat(value);
  }
}

function ratioHeight(width: number, aspectRatio?: string) {
  if (!aspectRatio) {
    return;
  }
  const [ratioWidth, ratioHeightValue] = aspectRatio.split("/").map(Number);
  if (!(ratioWidth && ratioHeightValue)) {
    return;
  }
  return width * (ratioHeightValue / ratioWidth);
}

export function ShopifyImage({
  alt,
  aspectRatio,
  crop = "center",
  data,
  decoding = "async",
  height,
  loader = ({ src, ...options }) => (src ? shopifyImageUrl(src, options) : ""),
  loading = "lazy",
  sizes,
  src,
  srcSetOptions = DEFAULT_SRC_SET_OPTIONS,
  style,
  width,
  ...props
}: ShopifyImageProps) {
  const source = src ?? data?.url ?? undefined;
  const imageRatio =
    aspectRatio ??
    (data?.width && data.height ? `${data.width}/${data.height}` : undefined);
  const fixedWidth = numericDimension(width);
  const fixedHeight =
    numericDimension(height) ??
    (fixedWidth ? ratioHeight(fixedWidth, imageRatio) : undefined);
  const widths = fixedWidth
    ? [fixedWidth, fixedWidth * 2, fixedWidth * 3]
    : Array.from(
        { length: srcSetOptions.intervals },
        (_, index) =>
          srcSetOptions.startingWidth + index * srcSetOptions.incrementSize,
      );
  const boundedWidths = widths.filter(
    (candidate) => !data?.width || candidate <= data.width,
  );
  const effectiveWidths = boundedWidths.length
    ? boundedWidths
    : widths.slice(0, 1);
  const srcSet = source
    ? effectiveWidths
        .map((candidate) => {
          const candidateHeight = ratioHeight(candidate, imageRatio);
          const url = loader({
            src: source,
            width: candidate,
            height: candidateHeight,
            crop,
          });
          return fixedWidth
            ? `${url} ${Math.max(1, Math.round(candidate / fixedWidth))}x`
            : `${url} ${Math.round(candidate)}w`;
        })
        .join(", ")
    : undefined;
  const fallbackWidth = fixedWidth ?? srcSetOptions.placeholderWidth;

  return (
    // oxlint-disable-next-line next/no-img-element -- Shopify CDN srcsets are generated here.
    <img
      {...props}
      alt={alt ?? data?.altText ?? ""}
      decoding={decoding}
      height={fixedHeight}
      loading={loading}
      sizes={fixedWidth ? undefined : sizes}
      src={
        source
          ? loader({
              src: source,
              width: fallbackWidth,
              height: fixedHeight ?? ratioHeight(fallbackWidth, imageRatio),
              crop,
            })
          : undefined
      }
      srcSet={srcSet}
      style={{
        width: fixedWidth ? undefined : (width ?? "100%"),
        aspectRatio: imageRatio,
        ...style,
      }}
      width={fixedWidth}
    />
  );
}
