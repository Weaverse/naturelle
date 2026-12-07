import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { MetaDescriptor } from "react-router";
import {
  getRouteSeoMeta,
  getSeoMeta,
  type SeoConfig,
} from "../app/utils/seo-meta.ts";

const rootSeo = {
  title: "Naturelle",
  titleTemplate: "%s | Hydrogen Demo Store",
  type: "website",
  siteName: "Naturelle",
  url: "https://store.example/en-us/products/cleanser?variant=1",
  media: {
    type: "image",
    url: "https://cdn.example/brand-cover.jpg",
    width: 1200,
    height: 630,
    altText: "Naturelle",
  },
} satisfies SeoConfig;

function values(tags: MetaDescriptor[], key: string) {
  return tags.flatMap((tag) => {
    if (
      ("property" in tag && tag.property === key) ||
      ("name" in tag && tag.name === key)
    ) {
      return ["content" in tag ? tag.content : undefined];
    }
    return [];
  });
}

test("product metadata emits the complete Open Graph and Twitter card set", () => {
  const tags = getRouteSeoMeta([{ id: "root", loaderData: { seo: rootSeo } }], {
    title: "Gel Cleanser",
    description: "A gentle cleanser.",
    type: "product",
    url: "https://store.example/en-us/products/cleanser?variant=2",
    media: {
      type: "image",
      url: "/images/cleanser.webp",
      width: 1254,
      height: 1254,
      altText: "Gel Cleanser",
    },
  });

  const image = "https://store.example/images/cleanser.webp";
  assert.deepEqual(values(tags, "og:type"), ["product"]);
  assert.deepEqual(values(tags, "og:site_name"), ["Naturelle"]);
  assert.deepEqual(values(tags, "og:url"), [
    "https://store.example/en-us/products/cleanser",
  ]);
  assert.deepEqual(values(tags, "og:image"), [image]);
  assert.deepEqual(values(tags, "og:image:url"), [image]);
  assert.deepEqual(values(tags, "og:image:secure_url"), [image]);
  assert.deepEqual(values(tags, "og:image:type"), ["image/webp"]);
  assert.deepEqual(values(tags, "og:image:width"), ["1254"]);
  assert.deepEqual(values(tags, "og:image:height"), ["1254"]);
  assert.deepEqual(values(tags, "og:image:alt"), ["Gel Cleanser"]);
  assert.deepEqual(values(tags, "twitter:card"), ["summary_large_image"]);
  assert.deepEqual(values(tags, "twitter:image"), [image]);
  assert.deepEqual(
    tags.filter((tag) => "title" in tag),
    [{ title: "Gel Cleanser" }],
  );
});

test("pages without their own image keep the shop social metadata", () => {
  for (const routeSeo of [
    { title: "Home" },
    { title: "About", media: { type: "image" as const, url: null } },
  ]) {
    const tags = getRouteSeoMeta(
      [{ id: "root", data: { seo: rootSeo } }],
      routeSeo,
    );
    assert.deepEqual(values(tags, "og:type"), ["website"]);
    assert.deepEqual(values(tags, "og:site_name"), ["Naturelle"]);
    assert.deepEqual(values(tags, "og:image"), [
      "https://cdn.example/brand-cover.jpg",
    ]);
    assert.deepEqual(values(tags, "twitter:card"), ["summary_large_image"]);
    assert.deepEqual(values(tags, "twitter:image"), [
      "https://cdn.example/brand-cover.jpg",
    ]);
  }
});

test("article and collection metadata preserve route images and types", () => {
  const article = getRouteSeoMeta([{ id: "root", data: { seo: rootSeo } }], {
    title: "Journal entry",
    type: "article",
    media: "https://cdn.example/article.png",
  });
  assert.deepEqual(values(article, "og:type"), ["article"]);
  assert.deepEqual(values(article, "og:image"), [
    "https://cdn.example/article.png",
  ]);

  const collection = getRouteSeoMeta([{ id: "root", data: { seo: rootSeo } }], {
    title: "Skin care",
    media: { type: "image", url: "//cdn.example/collection.png" },
  });
  assert.deepEqual(values(collection, "og:type"), ["website"]);
  assert.deepEqual(values(collection, "og:image"), [
    "https://cdn.example/collection.png",
  ]);
});

test("a page without an image uses a summary Twitter card", () => {
  const tags = getSeoMeta({ title: "No image" });
  assert.deepEqual(values(tags, "twitter:card"), ["summary"]);
  assert.deepEqual(values(tags, "twitter:image"), []);
});

test("unsafe image URLs are not advertised to social crawlers", () => {
  const tags = getSeoMeta({
    title: "Unsafe image",
    media: "data:image/svg+xml,<svg />",
  });
  assert.deepEqual(values(tags, "og:image"), []);
  assert.deepEqual(values(tags, "twitter:card"), ["summary"]);
  assert.deepEqual(values(tags, "twitter:image"), []);
});

test("an unsafe route image does not replace the shop fallback", () => {
  const tags = getRouteSeoMeta([{ id: "root", data: { seo: rootSeo } }], {
    title: "Unsafe route image",
    url: "https://store.example/en-us/pages/about",
    media: "javascript:alert(1)",
  });
  assert.deepEqual(values(tags, "og:image"), [
    "https://cdn.example/brand-cover.jpg",
  ]);
  assert.deepEqual(values(tags, "twitter:image"), [
    "https://cdn.example/brand-cover.jpg",
  ]);
});

test("an image-free product keeps the shop social image fallback", () => {
  const tags = getRouteSeoMeta([{ id: "root", data: { seo: rootSeo } }], {
    title: "Image-free product",
    type: "product",
    url: "https://store.example/en-us/products/image-free",
    media: null,
  });
  assert.deepEqual(values(tags, "og:type"), ["product"]);
  assert.deepEqual(values(tags, "og:image"), [
    "https://cdn.example/brand-cover.jpg",
  ]);
  assert.deepEqual(values(tags, "twitter:card"), ["summary_large_image"]);
  assert.deepEqual(values(tags, "twitter:image"), [
    "https://cdn.example/brand-cover.jpg",
  ]);
});

test("every public page meta function merges the root social metadata", () => {
  for (const name of [
    "($locale)._index.tsx",
    "($locale).products.$handle.tsx",
    "($locale).collections.$handle.tsx",
    "($locale).blogs.$blogHandle.$articleHandle.tsx",
    "($locale).pages.$handle.tsx",
    "($locale).search.tsx",
    "($locale).products._index.tsx",
    "($locale).collections._index.tsx",
    "($locale).blogs.$blogHandle._index.tsx",
  ]) {
    const source = readFileSync(
      new URL(`../app/routes/${name}`, import.meta.url),
      "utf8",
    );
    assert.match(source, /getRouteSeoMeta\(matches,/);
  }
});
