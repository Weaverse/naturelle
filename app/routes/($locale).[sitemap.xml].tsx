import { flattenConnection, gql } from "@shopify/hydrogen";
import type { LoaderFunctionArgs } from "react-router";
import type { SitemapsQuery } from "storefront-api.generated";
import invariant from "tiny-invariant";
import { CACHE_LONG } from "~/utils/cache";
import { ensureSupportedLocale } from "~/utils/locale";
import { unwrapStorefront } from "~/utils/storefront";

const MAX_URLS = 250; // the google limit is 50K, however, SF API only allow querying for 250 resources each time

interface ProductEntry {
  url: string;
  lastMod: string;
  changeFreq: string;
  image?: {
    url: string;
    title?: string;
    caption?: string;
  };
}

export async function loader({ request, context }: LoaderFunctionArgs) {
  ensureSupportedLocale(request, context);
  const { storefront } = context;
  const data = unwrapStorefront<SitemapsQuery>(
    await storefront.graphql(SITEMAP_QUERY, {
      variables: { urlLimits: MAX_URLS },
      cache: CACHE_LONG,
    }),
  );

  invariant(data, "Sitemap data is missing");

  const localeBaseUrl = `${new URL(request.url).origin}${storefront.locale.pathPrefix}`;

  return new Response(shopSitemap({ data, baseUrl: localeBaseUrl }), {
    headers: {
      "content-type": "application/xml",
      // Cache for 24 hours
      "cache-control": `max-age=${60 * 60 * 24}`,
    },
  });
}

function xmlEncode(string: string) {
  return string.replace(/[&<>'"]/g, (char) => `&#${char.charCodeAt(0)};`);
}

function shopSitemap({
  data,
  baseUrl,
}: {
  data: SitemapsQuery;
  baseUrl: string;
}) {
  const productsData = flattenConnection(data.products)
    .filter((product) => product.onlineStoreUrl)
    .map((product) => {
      const url = `${baseUrl}/products/${xmlEncode(product.handle)}`;

      const finalObject: ProductEntry = {
        url,
        lastMod: product.updatedAt,
        changeFreq: "daily",
      };

      if (product.featuredImage?.url) {
        finalObject.image = {
          url: xmlEncode(product.featuredImage.url),
        };

        if (product.title) {
          finalObject.image.title = xmlEncode(product.title);
        }

        if (product.featuredImage.altText) {
          finalObject.image.caption = xmlEncode(product.featuredImage.altText);
        }
      }

      return finalObject;
    });

  const collectionsData = flattenConnection(data.collections)
    .filter((collection) => collection.onlineStoreUrl)
    .map((collection) => {
      const url = `${baseUrl}/collections/${collection.handle}`;

      return {
        url,
        lastMod: collection.updatedAt,
        changeFreq: "daily",
      };
    });

  const pagesData = flattenConnection(data.pages)
    .filter((page) => page.onlineStoreUrl)
    .map((page) => {
      const url = `${baseUrl}/pages/${page.handle}`;

      return {
        url,
        lastMod: page.updatedAt,
        changeFreq: "weekly",
      };
    });

  const urlsDatas = [...productsData, ...collectionsData, ...pagesData];

  return `
    <urlset
      xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
      xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
    >
      ${urlsDatas.map((url) => renderUrlTag(url)).join("")}
    </urlset>`;
}

function renderUrlTag({
  url,
  lastMod,
  changeFreq,
  image,
}: {
  url: string;
  lastMod?: string;
  changeFreq?: string;
  image?: {
    url: string;
    title?: string;
    caption?: string;
  };
}) {
  return `
    <url>
      <loc>${url}</loc>
      <lastmod>${lastMod}</lastmod>
      <changefreq>${changeFreq}</changefreq>
      ${
        image
          ? `
        <image:image>
          <image:loc>${image.url}</image:loc>
          <image:title>${image.title ?? ""}</image:title>
          <image:caption>${image.caption ?? ""}</image:caption>
        </image:image>`
          : ""
      }

    </url>
  `;
}

const SITEMAP_QUERY = gql(`
  query sitemaps($urlLimits: Int, $language: LanguageCode)
  @inContext(language: $language) {
    products(
      first: $urlLimits
      query: "published_status:'online_store:visible'"
    ) {
      nodes {
        updatedAt
        handle
        onlineStoreUrl
        title
        featuredImage {
          url
          altText
        }
      }
    }
    collections(
      first: $urlLimits
      query: "published_status:'online_store:visible'"
    ) {
      nodes {
        updatedAt
        handle
        onlineStoreUrl
      }
    }
    pages(first: $urlLimits, query: "published_status:'published'") {
      nodes {
        updatedAt
        handle
        onlineStoreUrl
      }
    }
  }
`);
