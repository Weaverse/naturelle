# Changelog

## 2026.12.1

- [breaking] Upgrade the storefront runtime from Hydrogen `2026.4` to
  `@shopify/hydrogen@2026.10.4` and from `@weaverse/hydrogen` v5 to `6.8.0`.
  Custom server, cart, analytics, customer-account, or Weaverse integrations
  should be reviewed against the new request lifecycle and package APIs.
- [feature] Add the Hydrogen `2026.10` Shopify request handlers, cart store,
  Customer Account session flow, Shopify analytics scripts, and Oxygen Worker
  runtime while preserving Markets-aware localized routes.
- [feature] Add the UCP profile and discovery link, agent manifests, complete
  product and collection sitemap URLs, crawlable policy pages, and complete
  Open Graph and Twitter product metadata for shopping agents and crawlers.
- [fix] Preserve the selected market in Hydrogen cart requests, custom discount
  and gift-card actions, and customer-account cart synchronization so cart
  currency, pricing, buyer country, and checkout stay in the active market.
- [fix] Restore accessible add-to-cart error feedback without firing the success
  callback when Shopify rejects a line or the cart request fails.
- [fix] Preserve collection and search sorting, filtering, pagination, result
  counts, and analytics after the legacy Hydrogen pagination components were
  removed.
- [fix] Preserve cart drawer and cart page behavior, including order notes,
  applied discounts, gift cards, checkout loading state, and the Shop Pay button
  height expected by the existing theme UI.
- [fix] Keep storefront data, redirects, SEO, CSP, analytics, Weaverse Studio
  preview, and response headers working with React Router `7.18`, React `19.2`,
  and the new Oxygen build output.
- [fix] Update MiniOxygen SSR dependency optimization and locale redirects so
  development and production previews render dynamic storefront data without
  immutable-header or CommonJS runtime errors.

## 2026.11.30

This catch-up release includes all Naturelle changes since `v3.0.0` and moves
the theme from semantic version tags to date-based versions.

- [breaking] Refresh the storefront visual system and layouts across the header,
  footer, homepage, collections, product pages, search, cart, blogs, policies,
  and customer-facing forms. Stores with customized section code or settings
  should compare their changes before upgrading.
- [breaking] Add Shopify Markets localization with locale-aware routes, links,
  prices, search, cart actions, and storefront messages. Custom routing and
  navigation integrations should be checked against the localized URL format.
- [breaking] Update local development support to Node.js
  `^22.18.0 || ^24.11.0` and the committed npm lockfile.
- [feature] Add a refreshed Naturelle design system with responsive navigation,
  richer product and collection cards, updated typography, theme colors, and
  expanded Weaverse Studio controls.
- [feature] Rebuild collection, search, product, quick-view, and cart shopping
  flows with shared filters, improved variant and quantity controls, selling
  plans, stock messaging, discounts, gift cards, and optimistic cart updates.
- [feature] Add configurable Hero story, Map, Promotion grid, Product grid,
  Product details, Contact highlights, FAQs, and Before and after experiences,
  plus expanded controls for existing content sections.
- [feature] Add integration-ready Judge.me reviews, Klaviyo newsletter, contact
  and back-in-stock flows, consent-aware analytics, and documented setup and
  fallback behavior.
- [feature] Add setup, deployment, section, integration, and Node compatibility
  documentation for merchants and theme developers.
- [fix] Improve responsive layouts, keyboard and dialog behavior, accessible
  controls, placeholder content, image sizing, and empty states throughout the
  storefront.
- [fix] Improve cart and checkout reliability, including inventory limits,
  rapid quantity changes, discount and gift-card feedback, and error handling.
- [fix] Improve collection and search filtering, result counts, pagination,
  predictive search, SEO, and no-results behavior.
- [fix] Pin Hydrogen to the compatible 2026.4 release line and modernize static
  checks and CI coverage for supported Node.js versions.

---

> Versioning switched from semver (`v3.0.0`) to date-based versions
> (`vYYYY.M.D`) on 2026.11.30.
