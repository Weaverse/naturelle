# Contributing to Naturelle

## Versioning Convention

Naturelle uses date-based versions in the format `YYYY.M.D` because it is a
theme that merchants fork and customize rather than a library with semver
compatibility guarantees.

- Standard release: `2026.11.30` with tag `v2026.11.30`
- Additional same-day releases: `2026.11.30-2`, `2026.11.30-3`
- Every release updates `package.json`, adds tagged entries to `CHANGELOG.md`,
  and publishes merchant-facing GitHub Release notes from `main`.
- Small merged changes may be included in the next release instead of requiring
  an immediate release.

Use these tags for every changelog entry:

- `[breaking]` for changes that may conflict with merchant customizations or
  require action
- `[feature]` for new storefront functionality, sections, settings, or
  integrations
- `[fix]` for bug fixes and corrections
