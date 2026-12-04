# Naturélle setup and usage guide

This guide is the operational reference for developers, interns, and merchants
working on Naturélle. It covers a fresh local setup, Shopify and Weaverse
connections, customization, and deployment to Shopify Oxygen.

## 1. What Naturélle is

Naturélle is a Shopify Hydrogen theme for beauty, skincare, cosmetics, and
editorial-led commerce stores. It has two customization layers:

1. **Code:** developers maintain React Router routes, Hydrogen commerce logic,
   reusable components, and Weaverse section schemas in this repository.
2. **Weaverse Studio:** merchants compose pages, reorder sections, select
   Shopify resources, edit content, and change global theme settings without
   editing code.

Shopify is the source of truth for products, collections, markets, customers,
menus, checkout, and orders. Weaverse is the source of truth for page
composition and theme-setting values.

## 2. Prerequisites

Install or obtain:

- Node.js **22.18.0–22.x or 24.11.0–24.x** (`node --version`)
- npm, included with Node.js (`npm --version`)
- Git (`git --version`)
- access to a Shopify store with the Hydrogen or Headless sales channel
- access to the corresponding Weaverse project
- Shopify CLI authentication when linking, pulling environment values, or
  deploying

Naturélle tracks `package-lock.json`; use npm and `npm ci` for reproducible
installs. Do not delete the lockfile or add a second lockfile.

### Node compatibility

Naturélle supports Node.js `^22.18.0 || ^24.11.0`. Use the latest patched
release in one of those two supported major lines. Earlier Node 22 minors,
odd-numbered majors, Node 26, and future majors are not part of this support
claim.

The committed lockfile resolves published Shopify CLI, Vite, GraphQL Codegen,
and MiniOxygen packages without postinstall source rewrites or local package
forks. Run `npm ci --engine-strict` when verifying the graph. Do not delete the
lockfile or add a second lockfile.

The npm overrides keep `motion-dom@12.23.23` and `motion-utils@12.23.6` so a
fresh resolution cannot recreate the incompatible Motion graph reported in
the shared installer issue. The published Weaverse CLI must also preserve this
lockfile during onboarding; that release-level work remains owned by
`Weaverse/weaverse#565`.

Routine pull-request CI uses Node 22.18.0 on Ubuntu. The separate Node
compatibility workflow is manual and covers the exact 22.18.0 and 24.11.0
minimums plus current patched releases on Linux, macOS, and Windows. Its dev
probe checks Hydrogen startup, codegen, the client transform, dependency
optimization, and Oxygen worker/SSR execution without merchant credentials.
Catalog rendering and Studio behavior are verified separately with approved
disposable configuration. See the
[`node-support-validation.md`](node-support-validation.md) record for completed
runs and outstanding acceptance.

On 2026-11-27, the manually triggered compatibility workflow completed the
strict clean install, selected dependency-graph check, codegen, typecheck,
application tests, translation check, production build, and credential-free
dev/optimizer/Oxygen worker probe for exact Node 22.18.0 and 24.11.0 plus the
current patched releases on Linux, macOS and Windows. The tested candidate was
`b288281b54dece89e1f387a93a1f9d851fb95477`, with lockfile SHA-256
`0614b4bfd7ed816168fb558137373c9f5d0d02015128fbb34ca92b8fefa74af9`.
Windows Node 22 required reruns after the first SSR request exceeded the former
120-second limit. The probe now restarts once after a Windows failure, with the
same bounded timeout and response assertions on both attempts. See the
[workflow run](https://github.com/Weaverse/naturelle/actions/runs/45934548577).

The same candidate and lockfile were also checked manually with Node 24.19.0
and npm 11.17.0 against approved disposable Shopify and Weaverse configuration.
Home, product and collection rendering, Studio connection, editing and
revalidation, publish persistence, and reload/reconnect behavior passed. Store
and project identifiers are intentionally not committed.

Published MiniOxygen does not include every hardening change evaluated by the
earlier local fork. The retained regression tests and
[`node-upstream-security.md`](node-upstream-security.md) record those upstream
dev/preview-server gaps; they are not silently treated as fixed.

Oxygen is available through Shopify's Hydrogen sales channel. A Shopify
development store can be used for development, but its Oxygen URLs may require
a store login.

## 3. Install and run locally

```bash
git clone <repository-url> naturelle
cd naturelle
npm ci
cp .env.example .env
```

Generate a unique session secret for your machine:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put the generated value in `SESSION_SECRET` in `.env`. Do not reuse a
production session secret locally.

Populate the four minimum values below, then start the app:

```bash
npm run dev
```

Open <http://localhost:3456>. The command generates React Router types, runs
Shopify GraphQL codegen, and starts Hydrogen's local MiniOxygen runtime.

### Minimum values needed to render

```env
SESSION_SECRET="<random-64-character-hex-string>"
PUBLIC_STORE_DOMAIN="<store>.myshopify.com"
PUBLIC_STOREFRONT_API_TOKEN="<public-storefront-token>"
WEAVERSE_PROJECT_ID="<weaverse-project-id>"
```

These values are enough for Shopify catalog data and published Weaverse
content. Checkout, customer accounts, analytics, and optional integrations
need the additional variables described below.

## 4. Environment variables

### Security and environment model

- `.env` is for local development only and is ignored by Git.
- `.env.example` contains variable names and placeholders only. Never add a
  usable credential to it.
- Oxygen variables are configured separately for **Preview**, **Production**,
  and any custom environments. A local `.env` is not uploaded by a Git push.
- Use `PUBLIC_*` only for values Shopify or the provider explicitly documents
  as browser-safe. The prefix is a naming convention, not a security control,
  and never makes a private credential safe to expose.
- Private Storefront, Weaverse, Judge.me, and Klaviyo tokens are server-only.
  Never add `PUBLIC_` to a private or admin token to make it available in
  browser code.
- Naturélle does not need a Shopify Admin API token to render the storefront.
- Project, storefront, shop, and public client IDs are identifiers rather than
  passwords. `WEAVERSE_API_KEY` is a private credential.
- If a private token is exposed, rotate it at the provider and update every
  affected Oxygen environment.

### Core Shopify and Weaverse variables

| Variable | Required | Exposure | Placeholder | Purpose/source |
| --- | --- | --- | --- | --- |
| `SESSION_SECRET` | Yes | **Private** | `<random-64-character-hex-string>` | Signs Hydrogen session cookies. Generate a different value for local, Preview, and Production. |
| `PUBLIC_STORE_DOMAIN` | Yes | Public identifier | `<store>.myshopify.com` | Shopify store domain from the Hydrogen/Headless channel. Do not use the custom storefront domain here. |
| `PUBLIC_STOREFRONT_API_TOKEN` | Yes | Public token | `<public-storefront-token>` | Public Storefront API token created by Shopify. This is not an Admin API token. |
| `PRIVATE_STOREFRONT_API_TOKEN` | Recommended in production | **Private** | `<private-storefront-token>` | Server-side Storefront API token. Oxygen normally provisions it. Never expose it in browser code. |
| `WEAVERSE_PROJECT_ID` | Yes | Public identifier | `<weaverse-project-id>` | Weaverse Studio project settings, project URL, or setup prompt. |
| `WEAVERSE_API_KEY` | For the Contact us form | **Private** | `<weaverse-api-key>` | Authenticates the server-side Weaverse mail request. Not required for Studio editing or ordinary page rendering. |
| `WEAVERSE_HOST` | For the Contact us form or a custom host | Configuration | `https://studio.weaverse.io` | Base host used by the contact action. Use the approved Studio/custom host for the project. |

### Shopify checkout, accounts, and analytics

| Variable | Required | Exposure | Placeholder | Purpose/source |
| --- | --- | --- | --- | --- |
| `PUBLIC_CHECKOUT_DOMAIN` | For checkout/consent | Public identifier | `<store>.myshopify.com` | Checkout domain from the same connected storefront. Usually provisioned by Hydrogen. |
| `PUBLIC_STOREFRONT_ID` | For complete analytics | Public identifier | `<hydrogen-storefront-id>` | Numeric Hydrogen storefront ID used by Shopify analytics. |
| `PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID` | For `/account` | Public client ID | `<customer-account-client-id>` | Customer Account API settings in the Hydrogen/Headless channel. |
| `SHOP_ID` | For customer accounts | Public identifier | `<numeric-shop-id>` | Numeric Shopify shop ID (digits only), not a Shop GID or domain. |
| `PUBLIC_GOOGLE_GTM_ID` | No | Public identifier | `GTM-XXXXXXX` | Optional Google Tag Manager container ID. |

Shopify CLI may also pull `PUBLIC_CUSTOMER_ACCOUNT_API_URL` because it is a
standard Hydrogen environment value. Naturélle's current Hydrogen client does
not read it; customer-account URLs are derived from `SHOP_ID` and the API
version. Keep a pulled value if another tool needs it, but do not treat it as a
replacement for `SHOP_ID`.

### Optional Naturélle integrations and content

| Variable | Exposure | Placeholder | Feature |
| --- | --- | --- | --- |
| `JUDGEME_PRIVATE_API_TOKEN` | **Private** | `<judgeme-private-api-token>` | Judge.me product ratings, reviews, and review submission. |
| `KLAVIYO_PRIVATE_API_TOKEN` | **Private** | `<klaviyo-private-api-token>` | Newsletter and back-in-stock APIs. |
| `KLAVIYO_NEWSLETTER_LIST_ID` | Server configuration | `<klaviyo-newsletter-list-id>` | Klaviyo list that receives newsletter subscriptions. |
| `PRODUCT_CUSTOM_DATA_METAFIELD` | Configuration | `<namespace.key>` | Product metafield read by product storytelling and hotspot sections; defaults to `custom.details` in code. |
| `METAOBJECT_COLORS_TYPE` | Configuration | `<shopify-metaobject-type>` | Shopify metaobject type used for color/image swatches. |

See [Third-party integrations](integrations.md) for provider scopes, setup, and
feature-specific behavior. Keep all real credentials in `.env`, Oxygen, or the
team's secret manager.

## 5. Connect Naturélle to Shopify

### Recommended: Hydrogen sales channel and Shopify CLI

Use this path for stores that deploy to Oxygen.

1. Install the [Hydrogen sales channel](https://apps.shopify.com/hydrogen) in
   Shopify.
2. Create a Hydrogen storefront or connect this repository to an existing one.
3. Authenticate and link the local repository:

   ```bash
   npx shopify hydrogen link
   ```

4. Pull Shopify-managed variables:

   ```bash
   npx shopify hydrogen env pull
   ```

5. Re-add or verify `SESSION_SECRET`, `WEAVERSE_PROJECT_ID`, and optional
   integration variables after the pull. The CLI may replace `.env`; keep a
   secure backup outside Git.
6. Run `npm run codegen`, restart `npm run dev`, and verify products,
   collections, cart, and checkout.

Shopify CLI command reference:
<https://shopify.dev/docs/api/shopify-cli/hydrogen>.

### Alternative: Headless sales channel

For external hosting or a store that does not use the Hydrogen channel,
install the [Headless sales channel](https://apps.shopify.com/headless), create
Storefront API credentials, and add them manually to `.env`.

At minimum, configure:

- `PUBLIC_STORE_DOMAIN`
- `PUBLIC_STOREFRONT_API_TOKEN`
- `PRIVATE_STOREFRONT_API_TOKEN` when server-side private access is available
- the Customer Account API variables when `/account` must work

Do not put a Shopify Admin API token in a Storefront API variable. Public and
private Storefront API tokens have different exposure and permissions.

### Customer Account API in local development

Customer Account OAuth requires approved callback, origin, and logout URLs and
does not authenticate against bare `localhost`. Start the project with:

```bash
npm run dev:ca
```

Follow the Shopify CLI prompts for the development URL. If needed, expose port
3456 through a stable HTTPS tunnel and add these URLs to the Shopify Customer
Account API application:

```text
Callback: https://<development-domain>/account/authorize
Origin:   https://<development-domain>
Logout:   https://<development-domain>
```

Do not add a temporary developer URL to production account settings without
coordinating with the team.

Reference: [Weaverse Customer Account API local development](https://weaverse.io/docs/development-guide/customer-account-local-dev).

## 6. Connect and use Weaverse Studio

1. Install the [Weaverse Hydrogen Customizer](https://apps.shopify.com/weaverse)
   and open the Naturélle project in Weaverse Studio.
2. Copy the project ID from Project settings, the project URL, or the setup
   prompt into `WEAVERSE_PROJECT_ID` in `.env`.
3. Start Naturélle with `npm run dev`.
4. In Studio, open **Project settings → Manage URLs / Preview URLs** and add:

   ```text
   http://localhost:3456
   ```

   Include the protocol, use `localhost` rather than `127.0.0.1`, and omit the
   trailing slash.
5. Select the local URL in Studio and confirm the preview connects and renders
   the current page.

If Studio cannot reach localhost, use an HTTPS tunnel and register that URL
instead. `WEAVERSE_API_KEY` is not required to edit pages in Studio or render
published content; keep it server-only when an authenticated workflow needs it.

### How Weaverse content reaches the storefront

- Routes call `context.weaverse.loadPage(...)` for a page type and handle.
- `app/weaverse/index.tsx` renders the returned Weaverse component tree.
- Available sections and blocks are registered in
  `app/weaverse/components.ts`.
- Global settings are loaded with `context.weaverse.loadThemeSettings()` and
  exposed through Weaverse's theme settings context.
- A component that is not registered cannot be inserted in Studio.

Studio publishes content for a Weaverse project. It does not deploy a new
version of the React/Hydrogen application.

## 7. Customize Naturélle

### Merchant workflow in Studio

Use Studio for content and presentation changes that should not require a code
deployment:

1. Select the page or template.
2. Add, remove, or reorder sections.
3. Select Shopify products, collections, blogs, or media.
4. Edit section content and layout settings.
5. Open **Theme settings** to change global search suggestions, variant
   presentation, layout, announcement bar, header, cart, footer, colors,
   product badges, typography, motion, quick view, and product cards.
6. Check desktop and mobile previews.
7. Publish the page/theme changes when ready.

Publishing Studio content and deploying code are separate actions. Published
content is read by the currently deployed app through `WEAVERSE_PROJECT_ID`.

### Theme settings reference

Theme settings apply across templates. Section settings apply only to the
selected section instance. Review both desktop and mobile previews after a
global change because the same token or setting can affect many pages.

| Group | What merchants configure | Important notes |
| --- | --- | --- |
| Search | Popular search keywords | Enter a comma-separated list. Search result layout and filters are implemented by the `/search` route, not by an insertable Studio section. |
| Product variants | Option names rendered as Shopify swatches, image thumbnails, dropdowns, or size/shape buttons | Values must match Shopify option names. An option should belong to only one presentation list. |
| Layout | Page width and responsive navigation heights | Treat these as global geometry; verify header, drawers, and full-width sections after changes. |
| Announcement bar | Up to six messages and icons, CTA, autoplay, timing, spacing, height, sticky behavior, and trial-shipping toggle | Keep messages short and ensure any promotion and CTA destination are current. |
| Header | Utility links, width, transparent mode, regular/transparent logos, and logo width | Supply a transparent-header logo with enough contrast for hero media. Menu structure still comes from Shopify navigation. |
| Cart | Banner, free-shipping threshold/messages, note, discount and gift-card controls, plus cart newsletter copy | The newsletter is rendered only when Klaviyo newsletter configuration is complete. Test cart drawer and full cart page. |
| Footer | Brand copy, width, social links, newsletter copy, trust labels, policy links, and payment icons | Policy links come from Shopify policies. Payment icons are display settings; enable only methods the store actually accepts. |
| Colors, typography, animations and effects | Global design tokens, base type scale, view transitions, and scroll reveal | Check contrast, motion preference, and long localized content before publishing. |
| Product badges | Sale, new-arrival, and sold-out labels and new-arrival age | These values affect product cards globally. |
| Quick view | Product form labels, stock treatment, policy links, media layout, thumbnails, and image spacing | Keep behavior aligned with the Product information and Single product sections. |
| Product card | Quick view, image ratio/radius/hover image, alignment, vendor, and price display | Use one catalog image treatment across collections and search. |

### Collection-card navigation

The header chooses its collection-card layout from the Shopify menu structure;
merchants do not need to add a special tag or use a particular menu title.

To use collection cards, create a top-level menu item whose direct children:

- all link to Shopify collections;
- all have a collection image; and
- have no nested menu items below them.

If those conditions are not met, the shared menu classifier selects the
journal, collection, image-card, dropdown, or multi-level layout from the
resource types and nesting structure. Desktop and mobile use that same
classification while rendering viewport-specific presentations.

Shopify resource data—products, variants, collections, menus, policies,
selling plans, metafields, and metaobjects—is edited in Shopify Admin. Studio
chooses and presents that data; it does not replace Shopify as its source of
truth. See the [section guide](sections.md) for Product details metafield
requirements and composition examples.

### Developer workflow

| Change | Primary location |
| --- | --- |
| Global setting definitions and defaults | `app/weaverse/schema.server.ts` |
| Theme settings mapped to CSS variables | `app/weaverse/style.tsx` |
| Base fonts and global CSS | `app/styles/app.css` |
| Reusable storefront UI | `app/components/` |
| Weaverse sections, blocks, loaders, and presets | `app/sections/` |
| Component registration | `app/weaverse/components.ts` |
| Route data and actions | `app/routes/` |

When adding a section:

1. Create its component and `createSchema()` definition in `app/sections/`.
2. Pass Weaverse's root props (`...rest`) to the rendered root element.
3. Add clear groups, labels, defaults, presets, and mobile behavior.
4. Register the module in `app/weaverse/components.ts`.
5. Verify insertion, editing, and responsive preview in Studio.

## 8. Validate changes

Run focused checks while developing, then the full project checks:

```bash
npm run check
npm run codegen
npm run typecheck
npm test
npm run routes-check
npm run build
```

For visual or interactive changes, also run:

```bash
npm run e2e
```

`npm run preview` builds and serves the production bundle locally. Use it to
catch differences between the dev server and the Oxygen build.

## 9. Deploy to Shopify Oxygen

### GitHub continuous deployment (recommended)

1. Push Naturélle to a GitHub repository.
2. In Shopify Admin → Hydrogen, create a storefront and connect the existing
   repository.
3. Shopify opens a pull request that adds the Oxygen GitHub workflow. Review
   and merge it; preserve its storefront-ID marker.
4. In **Storefront settings → Environments and variables**, configure Preview
   and Production separately.
5. Keep Shopify's read-only variables. Add `WEAVERSE_PROJECT_ID`, a unique
   `SESSION_SECRET`, and any Naturélle integration variables needed in that
   environment.
6. Run the validation commands locally and push the branch. Non-production
   branches deploy to Preview; the configured production branch deploys to
   Production.
7. Verify the Oxygen URL, catalog, cart, checkout, customer login, Studio
   content, analytics, and enabled integrations.
8. Publish the Hydrogen storefront, attach the custom domain, and register the
   production URL as a Weaverse Preview URL.

Oxygen deployment variables and their values are immutable for an existing
deployment. After adding, changing, or rotating a variable, create a new
deployment.

References:

- <https://shopify.dev/docs/storefronts/headless/hydrogen/deployments/github>
- <https://shopify.dev/docs/storefronts/headless/hydrogen/environments>
- <https://weaverse.io/docs/guides/deployment/oxygen>

### Manual or custom CI deployment

For a linked storefront, deploy directly with:

```bash
npx shopify hydrogen deploy
```

To deploy explicitly to Preview:

```bash
npx shopify hydrogen deploy --preview
```

Custom CI must store `SHOPIFY_HYDROGEN_DEPLOYMENT_TOKEN` as a protected CI
secret. Do not put this token in `.env.example`, browser code, or a repository
file.

## 10. Troubleshooting

### `SESSION_SECRET environment variable is not set`

Generate a random value, add it to local `.env`, and restart `npm run dev`.
Configure a separate value in each Oxygen environment.

### Products, collections, or menus are empty / Storefront API returns 401

- Confirm `PUBLIC_STORE_DOMAIN` is `<store>.myshopify.com`.
- Pull fresh values with `npx shopify hydrogen env pull`.
- Confirm the Storefront API permissions include the queried resources.
- Confirm products and collections are published to the relevant sales channel.
- Restart the dev server after changing `.env`.

### GraphQL or generated TypeScript errors

Run `npm run codegen`, then `npm run typecheck`. If codegen fails, fix the
Shopify connection and credentials before changing generated `.d.ts` files.

### Port 3456 is already in use

Stop the previous Hydrogen process before starting Naturélle again. Studio is
configured for port 3456, so an automatically selected port will leave Studio
pointing to the wrong URL.

### `EMFILE: too many open files, watch`

Close duplicate development servers and other large file-watching processes,
then restart the terminal and `npm run dev`. Exclude generated/build folders
from editor watchers if the issue repeats.

### Weaverse preview is blank, disconnected, or reports `INVALID_URL`

- Confirm `WEAVERSE_PROJECT_ID` belongs to the intended Studio project.
- Use `http://localhost:3456` with a protocol and no trailing slash.
- Use `localhost`, not `127.0.0.1`.
- Confirm `npm run dev` is still running on port 3456.
- Set `WEAVERSE_HOST` only when the team uses a trusted custom host.
- Check whether browser privacy settings block iframe or websocket access.

### A section does not appear in Studio

Confirm it exports a schema and is registered in
`app/weaverse/components.ts`. Also check the schema's page-type condition and
any per-page limit.

### Studio changes do not appear on Oxygen

- Confirm Oxygen uses the same `WEAVERSE_PROJECT_ID` as Studio.
- Confirm the page/theme change was published, not only previewed.
- Add the Oxygen or custom-domain URL to Weaverse Preview URLs.
- Redeploy after changing Oxygen environment variables.

### Customer login redirects fail locally

Bare localhost is not a valid Customer Account OAuth origin. Run
`npm run dev:ca`, use the generated HTTPS development URL, and verify callback,
origin, and logout URLs in Shopify Customer Account API settings.

### Checkout does not open from localhost

Confirm the cart has a valid Shopify checkout URL and that
`PUBLIC_CHECKOUT_DOMAIN` belongs to the connected storefront. Checkout remains
hosted by Shopify and does not stay on localhost.

### Newsletter, back-in-stock, contact, or reviews are unavailable

These integrations fail closed when their server-only variables are missing.
Configure the relevant provider values: Klaviyo for newsletter/back-in-stock,
`WEAVERSE_HOST` and `WEAVERSE_API_KEY` for Contact us, or Judge.me for reviews.
Restart locally or redeploy on Oxygen and inspect server logs. Never expose
provider error payloads or tokens to the browser.

### `env pull` removed Weaverse or integration values

Shopify only knows Shopify-managed values. Restore `WEAVERSE_PROJECT_ID`, the
local `SESSION_SECRET`, and integration variables from the team's secure secret
manager—never from Git history.

### Oxygen deploy succeeds but uses old configuration

Environment-variable changes do not mutate existing Oxygen deployments.
Trigger a new deployment after saving the updated variables.
