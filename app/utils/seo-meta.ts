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
  type?: "website" | "product" | "article";
  siteName?: Maybe<string>;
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

function mediaUrl(media: Maybe<string> | SeoMedia) {
  return typeof media === "string" ? media : media?.url;
}

function absoluteUrl(url: Maybe<string>, base?: Maybe<string>) {
  if (!url) {
    return;
  }
  try {
    const resolved = new URL(url, base ?? undefined);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return;
    }
    return resolved.toString();
  } catch {
    return;
  }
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
  if (extension === "webp") {
    return "image/webp";
  }
  if (extension === "avif") {
    return "image/avif";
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
    const current = { ...input };
    if (
      current.media == null ||
      !arrayOf(current.media).some((media) =>
        Boolean(absoluteUrl(mediaUrl(media), current.url ?? seo.url)),
      )
    ) {
      delete current.media;
    }
    const previousJsonLd = seo.jsonLd;
    Object.assign(seo, current);
    seo.jsonLd =
      previousJsonLd && current.jsonLd
        ? [...arrayOf(previousJsonLd), ...arrayOf(current.jsonLd)]
        : (current.jsonLd ?? previousJsonLd);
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
  if (seo.type) {
    descriptors.push({ property: "og:type", content: seo.type });
  }
  if (seo.siteName) {
    descriptors.push({ property: "og:site_name", content: seo.siteName });
  }
  let twitterImage: string | undefined;
  if (seo.media) {
    for (const media of arrayOf(seo.media)) {
      if (typeof media === "string") {
        const url = absoluteUrl(media, seo.url);
        if (url) {
          descriptors.push({ property: "og:image", content: url });
          twitterImage ??= url;
        }
      } else if (media?.url) {
        const type = media.type ?? "image";
        const url = absoluteUrl(media.url, seo.url);
        if (!url) {
          continue;
        }
        descriptors.push(
          { property: `og:${type}`, content: url },
          { property: `og:${type}:url`, content: url },
          { property: `og:${type}:secure_url`, content: url },
          { property: `og:${type}:type`, content: mediaMimeType(url) },
        );
        if (type === "image") {
          twitterImage ??= url;
        }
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
  if (twitterImage) {
    descriptors.push(
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: twitterImage },
    );
  } else if (title) {
    descriptors.push({ name: "twitter:card", content: "summary" });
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

type SeoMetaMatch = {
  id: string;
  data?: unknown;
  loaderData?: unknown;
};

export function getRouteSeoMeta(
  matches: readonly SeoMetaMatch[],
  routeSeo?: SeoConfig | null,
  options?: { titleWithStoreName?: boolean },
) {
  const rootMatch = matches.find((match) => match.id === "root");
  const rootData = (rootMatch?.loaderData ?? rootMatch?.data) as
    | { seo?: SeoConfig }
    | undefined;
  const rootSeo = rootData?.seo;
  const socialDefaults: SeoConfig | undefined = rootSeo
    ? {
        type: rootSeo.type,
        siteName: rootSeo.siteName,
        media: rootSeo.media,
        url: rootSeo.url,
      }
    : undefined;
  const resolvedRouteSeo =
    options?.titleWithStoreName && routeSeo && rootSeo?.siteName
      ? {
          ...routeSeo,
          titleTemplate: `%s | ${rootSeo.siteName}`,
        }
      : routeSeo;
  return getSeoMeta(socialDefaults, resolvedRouteSeo);
}
