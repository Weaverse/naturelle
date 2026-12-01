import type { MetaDescriptor } from "react-router";
import type { Thing, WithContext } from "schema-dts";

type Maybe<T> = T | null | undefined;

export interface SeoMedia {
  type?: "image" | "video" | "audio";
  url?: Maybe<string>;
  height?: Maybe<number>;
  width?: Maybe<number>;
  altText?: Maybe<string>;
}

export interface SeoConfig {
  title?: Maybe<string>;
  titleTemplate?: Maybe<string>;
  description?: Maybe<string>;
  url?: Maybe<string>;
  handle?: Maybe<string>;
  media?: Maybe<string> | SeoMedia | (Maybe<string> | SeoMedia)[];
  jsonLd?: WithContext<Thing> | WithContext<Thing>[];
  alternates?:
    | { language: string; default?: boolean; url: string }
    | { language: string; default?: boolean; url: string }[];
  robots?: {
    noIndex?: boolean;
    noFollow?: boolean;
    noArchive?: boolean;
    noImageIndex?: boolean;
    noSnippet?: boolean;
    noTranslate?: boolean;
    maxImagePreview?: "none" | "standard" | "large";
    maxSnippet?: number;
    maxVideoPreview?: number;
    unavailableAfter?: string;
  };
}

function arrayOf<T>(value: T | T[]) {
  return Array.isArray(value) ? value : [value];
}

function mediaMimeType(url?: Maybe<string>) {
  const extension = url?.split(/[?#]/)[0].split(".").pop()?.toLowerCase();
  if (extension === "png") {
    return "image/png";
  }
  if (extension === "gif") {
    return "image/gif";
  }
  if (extension === "svg") {
    return "image/svg+xml";
  }
  if (extension === "mp3") {
    return "audio/mpeg";
  }
  return "image/jpeg";
}

// The branches below map independent SEO fields to independent descriptors.
// oxlint-disable-next-line weaverse/cognitive-complexity
export function getSeoMeta(
  ...inputs: (SeoConfig | null | undefined)[]
): MetaDescriptor[] {
  const seo: SeoConfig = {};
  for (const input of inputs) {
    if (!input) {
      continue;
    }
    const previousJsonLd = seo.jsonLd;
    Object.assign(seo, input);
    seo.jsonLd =
      previousJsonLd && input.jsonLd
        ? [...arrayOf(previousJsonLd), ...arrayOf(input.jsonLd)]
        : (input.jsonLd ?? previousJsonLd);
  }
  const descriptors: MetaDescriptor[] = [];
  const title = seo.title
    ? (seo.titleTemplate?.replace("%s", seo.title) ?? seo.title)
    : undefined;
  if (title) {
    descriptors.push(
      { title },
      { property: "og:title", content: title },
      { name: "twitter:title", content: title },
    );
  }
  if (seo.description) {
    descriptors.push(
      { name: "description", content: seo.description },
      { property: "og:description", content: seo.description },
      { name: "twitter:description", content: seo.description },
    );
  }
  if (seo.url) {
    const href = seo.url.split("?")[0].replace(/\/$/, "");
    descriptors.push(
      { tagName: "link", rel: "canonical", href },
      { property: "og:url", content: href },
    );
  }
  if (seo.handle) {
    descriptors.push(
      { name: "twitter:site", content: seo.handle },
      { name: "twitter:creator", content: seo.handle },
    );
  }
  if (seo.media) {
    for (const media of arrayOf(seo.media)) {
      if (typeof media === "string") {
        descriptors.push({ property: "og:image", content: media });
      } else if (media?.url) {
        const type = media.type ?? "image";
        descriptors.push(
          { property: `og:${type}:url`, content: media.url },
          { property: `og:${type}:secure_url`, content: media.url },
          { property: `og:${type}:type`, content: mediaMimeType(media.url) },
        );
        if (media.width) {
          descriptors.push({
            property: `og:${type}:width`,
            content: String(media.width),
          });
        }
        if (media.height) {
          descriptors.push({
            property: `og:${type}:height`,
            content: String(media.height),
          });
        }
        if (media.altText) {
          descriptors.push({
            property: `og:${type}:alt`,
            content: media.altText,
          });
        }
      }
    }
  }
  for (const jsonLd of seo.jsonLd ? arrayOf(seo.jsonLd) : []) {
    descriptors.push({ "script:ld+json": jsonLd } as MetaDescriptor);
  }
  for (const alternate of seo.alternates ? arrayOf(seo.alternates) : []) {
    descriptors.push({
      tagName: "link",
      rel: "alternate",
      hrefLang: `${alternate.language}${alternate.default ? "-default" : ""}`,
      href: alternate.url,
    });
  }
  if (seo.robots) {
    const values = [
      seo.robots.noIndex ? "noindex" : "index",
      seo.robots.noFollow ? "nofollow" : "follow",
      seo.robots.noArchive && "noarchive",
      seo.robots.noImageIndex && "noimageindex",
      seo.robots.noSnippet && "nosnippet",
      seo.robots.noTranslate && "notranslate",
      seo.robots.maxImagePreview &&
        `max-image-preview:${seo.robots.maxImagePreview}`,
      seo.robots.maxSnippet && `max-snippet:${seo.robots.maxSnippet}`,
      seo.robots.maxVideoPreview &&
        `max-video-preview:${seo.robots.maxVideoPreview}`,
      seo.robots.unavailableAfter &&
        `unavailable_after:${seo.robots.unavailableAfter}`,
    ].filter(Boolean);
    descriptors.push({ name: "robots", content: values.join(",") });
  }
  return descriptors;
}
