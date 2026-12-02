# Changelog

## 0.2.0 — 2026-12-02

### Fixed (live Sitecore Search path)
- **Server-side SDK initialization.** Searches from the Route Handler / Server Component used `@sitecore-cloudsdk/search/browser` without initializing the SDK, so every live request failed with `IE-0018`. Now uses `@sitecore-cloudsdk/core/server` + `search/server`, initialized once per process.
- **Response mapping.** `getWidgetData` returns `{ widgets: [...] }`; the mapper read `content` / `total_item` / `facet` from the top level and always produced 0 results. It now reads the matching widget.
- **Sort choices** are read from `sort.choices` (was `sort.choice`, so sort options never appeared).
- **Facet filters were never sent.** Selected values are now sent as `facet.types[].filter` and keyed by facet value **id**.
- **Sort direction.** Was sending invented names like `title__desc`; now sends `{ name, order }`.
- **Outages shown as "No results".** The SDK resolves `null` on errors; this is now surfaced as a 502 / error message.

### Fixed (events & privacy)
- Events were never sent (`setSearchConsent` was never called) while the SDK set cookies **before** consent. The SDK now initializes only after consent; events wait for it.
- Widget id in the browser was always `'default'` (server-only env var read in a client component). Settings are passed from the server.
- `pageView` language was hard-coded to `en`; facet click sent positions/counts of 0; item click used the result URL as `pathname` and a page-relative position; pagination misused `widgetNavigationClick`. All corrected.
- Double fetch on every state change (server + client). The client no longer refetches.
- Search user `uuid` is forwarded from the `sc_cid` cookie (Cloud SDK 0.6 name) for personalization.

### Added (POC)
- Preview search panel (suggestions + top hits) via `/api/preview`.
- Geo "near me" filter using the SDK `GeoFilter` (replaces the unused `geo.ts` stub).
- Consent banner + `useConsent()` hook.
- Active filter chips, keyphrase highlighting, demo-mode banner, optimistic UI (`useOptimistic`).
- Mock backend now supports facets (by id, dynamic-OR counts), sort, geo.

### Changed
- Next 14 → **16.4**, React 18 → **19.3**, Tailwind 3 → **4.3**, Vitest 2 → **5.1**, Storybook 10 → **11** (`@storybook/nextjs-vite`), ESLint **10** flat config, TypeScript **6.0**, Playwright **1.65**, jsdom **31**, `@testing-library/jest-dom` **8**.
- Node 22.12+ required; CI on Node 24.
- `npm audit`: 3 vulnerabilities → 0.
- Removed Storybook starter files and the `/api/config` route.
- Tests: 37 → 77 unit/component tests; 5 → 11 Playwright tests.
