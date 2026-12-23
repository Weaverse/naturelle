import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createMemoryRouter, type MetaDescriptor } from "react-router";
import { seoPayload } from "../app/.server/seo.ts";
import { skipRevalidationForCartActions } from "../app/utils/revalidation.ts";
import {
  getRouteSeoMeta,
  getSeoMeta,
  type SeoConfig,
} from "../app/utils/seo-meta.ts";

const rootSeo = {
  title: "Naturelle",
  titleTemplate: "%s | Naturelle",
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

function waitForIdle(router: ReturnType<typeof createMemoryRouter>) {
  return new Promise<void>((resolve) => {
    if (router.state.initialized && router.state.navigation.state === "idle") {
      resolve();
      return;
    }
    const unsubscribe = router.subscribe((state) => {
      if (state.initialized && state.navigation.state === "idle") {
        unsubscribe();
        resolve();
      }
    });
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

test("store SEO uses Shopify's name and description", () => {
  const shop = {
    name: "Naturelle",
    description: "Botanical skin care.",
  };
  const root = seoPayload.root({ shop, url: "https://store.example" });
  const home = seoPayload.home({ shop, url: "https://store.example" });

  assert.equal(root.titleTemplate, "%s");
  assert.equal(home.titleTemplate, "%s | Naturelle");
  assert.equal(home.description, "Botanical skin care.");
  assert.equal(
    seoPayload.home({
      shop: { name: "Naturelle", description: "" },
      url: "https://store.example",
    }).description,
    "",
  );
});

test("a route without its own metadata renders the store name once", () => {
  const root = seoPayload.root({
    shop: { name: "Naturelle", description: "Botanical skin care." },
    url: "https://store.example/policies",
  });
  const tags = getSeoMeta(root);

  assert.deepEqual(
    tags.filter((tag) => "title" in tag),
    [{ title: "Naturelle" }],
  );
});

test("homepage metadata preserves Shopify descriptions over 155 characters", () => {
  const description =
    "Naturelle creates botanical skin care with thoughtfully sourced ingredients for daily rituals, including gentle cleansers, nourishing moisturizers, and restorative treatments for every skin type.";
  assert.ok(description.length > 155);

  const home = seoPayload.home({
    shop: { name: "Naturelle", description },
    url: "https://store.example",
  });
  const tags = getSeoMeta(home);

  assert.equal(home.description, description);
  assert.deepEqual(values(tags, "description"), [description]);
  assert.deepEqual(values(tags, "og:description"), [description]);
  assert.deepEqual(values(tags, "twitter:description"), [description]);
});

test("blog metadata falls back to the blog title and uses the store name", () => {
  const blog = seoPayload.blog({
    blog: {
      title: "News",
      seo: { title: null, description: null },
    },
    shop: { name: "Weaverse Naturelle" },
    url: "https://store.example/blogs/news",
  });

  assert.equal(blog.title, "News");
  assert.equal(blog.titleTemplate, "%s | Weaverse Naturelle");
  assert.deepEqual(
    getSeoMeta(blog).filter((tag) => "title" in tag),
    [{ title: "News | Weaverse Naturelle" }],
  );
});

test("generic page metadata can use the root store name", () => {
  for (const title of [
    "Collections",
    "All Products",
    "Search",
    "Cart",
    "Blogs",
    "Policies",
  ]) {
    const tags = getRouteSeoMeta(
      [{ id: "root", data: { seo: rootSeo } }],
      { title, titleTemplate: `%s | ${title}` },
      { titleWithStoreName: true },
    );

    assert.deepEqual(
      tags.filter((tag) => "title" in tag),
      [{ title: `${title} | Naturelle` }],
    );
  }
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

test("client navigation uses each destination URL without reloading root", async () => {
  let rootLoads = 0;
  const router = createMemoryRouter(
    [
      {
        id: "root",
        path: "/:locale",
        loader: ({ request }) => {
          rootLoads += 1;
          return { seo: { ...rootSeo, url: request.url } };
        },
        shouldRevalidate: skipRevalidationForCartActions,
        children: [
          {
            id: "home",
            index: true,
            loader: ({ request }) => ({
              seo: { title: "Home", url: request.url },
            }),
          },
          {
            id: "product",
            path: "products/:handle",
            loader: ({ request }) => ({
              seo: { title: "Cleanser", type: "product", url: request.url },
            }),
          },
          ...[
            { id: "cart", path: "cart", title: "Cart" },
            { id: "blogs", path: "blogs", title: "Blogs" },
            { id: "policies", path: "policies", title: "Policies" },
            {
              id: "policy",
              path: "policies/:handle",
              title: "Privacy Policy",
            },
          ].map(({ id, path, title }) => ({
            id,
            path,
            loader: ({ request }: { request: Request }) => ({
              seo: { title, url: request.url },
            }),
          })),
        ],
      },
    ],
    { initialEntries: ["/en-us/products/cleanser"] },
  );

  try {
    await waitForIdle(router);
    for (const [pathname, routeId] of [
      ["/en-us", "home"],
      ["/en-us/cart", "cart"],
      ["/en-us/blogs", "blogs"],
      ["/en-us/policies", "policies"],
      ["/en-us/policies/privacy-policy", "policy"],
    ] as const) {
      await router.navigate(pathname);
      await waitForIdle(router);

      const matches = router.state.matches.map((match) => ({
        id: match.route.id,
        data: router.state.loaderData[match.route.id],
      }));
      const routeData = router.state.loaderData[routeId] as { seo: SeoConfig };
      const tags = getRouteSeoMeta(matches, routeData.seo);
      const canonical = tags.find(
        (tag) => "rel" in tag && tag.rel === "canonical",
      );
      const expectedUrl = `http://localhost${pathname}`;

      assert.equal(router.state.location.pathname, pathname);
      assert.equal(
        canonical && "href" in canonical ? canonical.href : undefined,
        expectedUrl,
      );
      assert.deepEqual(values(tags, "og:url"), [expectedUrl]);
    }
    assert.equal(rootLoads, 1);
  } finally {
    router.dispose();
  }

  const homepageSource = readFileSync(
    new URL("../app/routes/($locale)._index.tsx", import.meta.url),
    "utf8",
  );
  assert.match(
    homepageSource,
    /seoPayload\.home\(\{\s*shop,\s*url:\s*request\.url\s*\}\)/,
  );

  for (const name of [
    "($locale).cart.tsx",
    "($locale).blogs._index.tsx",
    "($locale).policies._index.tsx",
    "($locale).policies.$handle.tsx",
  ]) {
    const source = readFileSync(
      new URL(`../app/routes/${name}`, import.meta.url),
      "utf8",
    );
    assert.match(source, /url:\s*request\.url/);
    assert.match(source, /url:\s*loaderData\?\.url/);
  }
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
