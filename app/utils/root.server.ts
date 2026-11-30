import {
  type ConsentConfig,
  gql,
  type ShopifyScriptsI18n,
  type ShopifyScriptsShop,
} from "@shopify/hydrogen";
import type { AppLoadContext, LoaderFunctionArgs } from "react-router";
import invariant from "tiny-invariant";
import { seoPayload } from "~/.server/seo";
import { POLICIES_QUERY } from "~/routes/($locale).policies._index";
import { CACHE_LONG } from "~/utils/cache";
import { getLocaleSegment, localeCode } from "~/utils/locale";
import { parseMenu } from "~/utils/menu";
import { unwrapStorefront } from "~/utils/storefront";

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 */
export async function loadCriticalData({
  request,
  context,
}: LoaderFunctionArgs) {
  const requestedLocale = getLocaleSegment(new URL(request.url).pathname);
  if (
    requestedLocale &&
    !context.localization.availableLocales.some(
      (locale) => localeCode(locale) === requestedLocale,
    )
  ) {
    throw new Response("Unsupported locale", { status: 404 });
  }

  const [layout, swatchesConfigs, weaverseTheme] = await Promise.all([
    getLayoutData(context),
    getSwatchesConfigs(context),
    context.weaverse.loadThemeSettings(),
  ]);

  const seo = seoPayload.root({ shop: layout.shop, url: request.url });
  const { storefront, env, localization } = context;

  return {
    layout,
    seo,
    shopifyScripts: getShopifyScriptsConfig(context, layout.shop.id),
    consent: {
      storefrontAccessToken: env.PUBLIC_STOREFRONT_API_TOKEN,
      mode: "default-banner",
    } satisfies Pick<ConsentConfig, "mode"> & {
      storefrontAccessToken?: string;
    },
    selectedLocale: localization.selectedLocale,
    availableLocales: localization.availableLocales,
    defaultLocale: localization.defaultLocale,
    weaverseTheme,
    googleGtmID: context.env.PUBLIC_GOOGLE_GTM_ID,
    swatchesConfigs,
    integrations: {
      judgeMe: Boolean(
        env.JUDGEME_PRIVATE_API_TOKEN && env.PUBLIC_STORE_DOMAIN,
      ),
      klaviyo: Boolean(env.KLAVIYO_PRIVATE_API_TOKEN),
      klaviyoNewsletter: Boolean(
        env.KLAVIYO_PRIVATE_API_TOKEN && env.KLAVIYO_NEWSLETTER_LIST_ID,
      ),
    },
  };
}

function getShopifyScriptsConfig(
  { storefront, env }: AppLoadContext,
  shopGid: string,
) {
  const storefrontId = env.PUBLIC_STOREFRONT_ID || "";
  const shop: ShopifyScriptsShop = {
    shopId: env.SHOP_ID || shopGid,
    storefrontId,
    myshopifyDomain: env.PUBLIC_STORE_DOMAIN,
  };
  const i18n: ShopifyScriptsI18n = {
    country: storefront.i18n.country,
    language: storefront.i18n.language,
    pathPrefix: storefront.i18n.pathPrefix,
    currency: storefront.i18n.currency,
  };
  return {
    shop,
    i18n,
    channel: storefrontId ? ("hydrogen" as const) : ("headless" as const),
    shopifyAnalytics: storefrontId !== "",
  };
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 */
export function loadDeferredData({ context }: LoaderFunctionArgs) {
  const { customerAccount } = context;

  return {
    isLoggedIn: customerAccount.isLoggedIn(),
  };
}

async function getLayoutData({ storefront, env }: AppLoadContext) {
  const [layoutData, policiesData] = await Promise.all([
    storefront
      .graphql(LAYOUT_QUERY, {
        variables: {
          headerMenuHandle: "main-menu",
          footerMenuHandle: "footer",
        },
        cache: CACHE_LONG,
      })
      .then(unwrapStorefront),
    storefront
      .graphql(POLICIES_QUERY, { cache: CACHE_LONG })
      .then(unwrapStorefront),
  ]);

  invariant(layoutData && policiesData, "No data returned from Shopify API");

  const customPrefixes = { CATALOG: "products" };

  const parsedHeaderMenu = layoutData?.headerMenu
    ? parseMenu(
        layoutData.headerMenu,
        layoutData.shop.primaryDomain.url,
        env,
        customPrefixes,
      )
    : undefined;
  const footerMenu = layoutData?.footerMenu
    ? parseMenu(
        layoutData.footerMenu,
        layoutData.shop.primaryDomain.url,
        env,
        customPrefixes,
      )
    : undefined;

  return {
    shop: {
      ...layoutData.shop,
      ...policiesData.shop,
    },
    headerMenu: parsedHeaderMenu,
    footerMenu,
  };
}

type Swatch = {
  id: string;
  name: string;
  value: string;
};

async function getSwatchesConfigs(context: AppLoadContext) {
  const { METAOBJECT_COLORS_TYPE: type } = context.env;
  if (!type) {
    return { colors: [], images: [] };
  }
  const { metaobjects } = unwrapStorefront(
    await context.storefront.graphql(SWATCHES_QUERY, {
      variables: { type },
      cache: CACHE_LONG,
    }),
  );
  const colors: Swatch[] = [];
  const images: Swatch[] = [];
  for (const { id, fields } of metaobjects.nodes) {
    const { value: color } = fields.find(({ key }) => key === "color") || {};
    const { reference: imageRef } =
      fields.find(({ key }) => key === "image") || {};
    const { value: name } = fields.find(({ key }) => key === "label") || {};
    if (imageRef) {
      const url = "image" in imageRef ? imageRef.image?.url : undefined;
      if (url) {
        images.push({ id, name, value: url });
      }
    } else if (color) {
      colors.push({ id, name, value: color });
    }
  }
  return { colors, images };
}

const LAYOUT_QUERY = gql(`
  query layout(
    $language: LanguageCode
    $headerMenuHandle: String!
    $footerMenuHandle: String!
  ) @inContext(language: $language) {
    shop {
      ...Shop
    }
    headerMenu: menu(handle: $headerMenuHandle) {
      ...Menu
    }
    footerMenu: menu(handle: $footerMenuHandle) {
      ...FooterMenu
    }
  }
  fragment Shop on Shop {
    id
    name
    description
    primaryDomain {
      url
    }
    brand {
      logo {
        image {
          url
        }
      }
    }
  }
  fragment MenuItem on MenuItem {
    id
    resourceId
    resource {
      __typename
      ... on Collection {
        title
        description
        image {
          altText
          height
          url
          width
        }
      }
      ... on Product {
        title
        description
        image: featuredImage {
          altText
          height
          url
          width
        }
        collections(first: 1) {
          nodes {
            title
          }
        }
      }
      ... on Article {
        image {
          altText
          height
          url
          width
        }
      }
    }
    tags
    title
    type
    url
  }

  fragment ChildMenuItem on MenuItem {
    ...MenuItem
  }
  fragment ParentMenuItem2 on MenuItem {
    ...MenuItem
    items {
      ...ChildMenuItem
    }
  }
  fragment ParentMenuItem on MenuItem {
    ...MenuItem
    items {
      ...ParentMenuItem2
    }
  }
  fragment Menu on Menu {
    id
    items {
      ...ParentMenuItem
    }
  }

  fragment FooterMenuItem on MenuItem {
    id
    resourceId
    tags
    title
    type
    url
  }
  fragment FooterChildMenuItem on MenuItem {
    ...FooterMenuItem
  }
  fragment FooterParentMenuItem2 on MenuItem {
    ...FooterMenuItem
    items {
      ...FooterChildMenuItem
    }
  }
  fragment FooterParentMenuItem on MenuItem {
    ...FooterMenuItem
    items {
      ...FooterParentMenuItem2
    }
  }
  fragment FooterMenu on Menu {
    id
    items {
      ...FooterParentMenuItem
    }
  }
`);
const SWATCHES_QUERY = gql(`
  query swatches($type: String!) {
    metaobjects(first: 250, type: $type) {
      nodes {
        id
        fields {
          key
          value
          reference {
            ... on MediaImage {
              image {
                id
                altText
                url: url(transform: { maxWidth: 300 })
                width
                height
              }
            }
          }
        }
      }
    }
  }
`);
