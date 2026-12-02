# Sitecore Search — Next.js Search Experience

A reusable **Next.js 16 App Router** search experience built on the **Sitecore Cloud SDK 0.6** — search, preview search, suggestions, facets, sorting, pagination, multi-language, geo ("near me") filtering and consent-aware Search event tracking, with a clean separation between Sitecore Search configuration and UI.

[![CI](https://github.com/uday0508/sitecore-search-nextjs-search-experience/actions/workflows/ci.yml/badge.svg)](https://github.com/uday0508/sitecore-search-nextjs-search-experience/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black)
![React](https://img.shields.io/badge/React-19-149eca)
![Sitecore Cloud SDK](https://img.shields.io/badge/Cloud%20SDK-0.6.1-red)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8)
![License](https://img.shields.io/badge/license-MIT-blue)

> **What changed in 0.2.0?** See [CHANGELOG.md](CHANGELOG.md). In short: the live Sitecore path now actually works (server-side SDK initialization, correct response mapping, facet filters, sort order), events are consent-gated and carry correct data, and the stack is upgraded to Next 16 / React 19 / Tailwind 4 / Vitest 5 / Storybook 11.

---

## Features

| Feature | Where |
| --- | --- |
| **Search (SSR)** | `app/search/page.tsx` → `lib/sitecore-search/search.ts` (Cloud SDK *server* module) |
| **Preview search** *(POC)* | Type-ahead panel with suggestions + top hits → `/api/preview` |
| **Suggestions** | Suggestion block on the widget, shown in the ARIA 1.2 combobox |
| **Facets** | Requested with `{ all: true }`; selections sent back as `facet.types[].filter` using facet value **ids** |
| **Sorting** | `sort: { choices: true, value: [{ name, order }] }`, URL token `name:asc\|desc` |
| **Pagination** | `limit` / `offset`, page number + size reported in `widgetView` |
| **Geo "near me"** *(POC)* | Browser geolocation → SDK `GeoFilter` on a `geo` attribute |
| **Active filter chips** *(POC)* | Removable chips + "Clear all" |
| **Keyphrase highlighting** *(POC)* | `<mark>` in result titles |
| **Consent banner** *(POC)* | SDK + cookies only after consent; swap for your CMP |
| **Optimistic UI** | React 19 `useOptimistic` — controls react instantly while the server renders |
| **Multi-language** | `?lang=xx-YY` → search `Context.locale` and event `language`/`country` |
| **Personalization-ready** | `sc_cid` browser id forwarded as `context.user.uuid` (after consent) |
| **Mock backend** | Full-featured local data when env vars are absent (facets, sort, geo, suggestions) |

---

## Quick start

```bash
npm install
npm run dev
```

Open <http://localhost:3000/search?q=sitecore>. Without configuration the app runs on **mock data** (a banner says so), so every feature is explorable without a Sitecore tenant.

Requires **Node 22.12+** (Node 24 LTS recommended).

```bash
npm run lint            # ESLint 10 (flat config, eslint-config-next)
npm run typecheck       # tsc --noEmit
npm test                # Vitest 5 — unit + component tests
npm run test:e2e        # Playwright against mock data
npm run build           # Production build
npm run storybook       # Storybook 11 (nextjs-vite) at http://localhost:6006
```

> Playwright can reuse a locally installed Chrome: `PW_CHROME_PATH=/path/to/chrome npm run test:e2e`.

---

## Connecting a real Sitecore Search tenant

### 1. Environment variables

Copy `.env.example` to `.env.local`:

| Variable | Required | Notes |
| --- | --- | --- |
| `SITECORE_SEARCH_EDGE_CONTEXT_ID` | ✅ | Cloud Portal → Admin → API Access |
| `SITECORE_SEARCH_SITE_NAME` | ✅ | Same place |
| `SITECORE_SEARCH_WIDGET_ID` | ✅ | Search results widget `rfk_id` |
| `SITECORE_SEARCH_ENTITY` | ✅ | e.g. `content` or `product` |
| `SITECORE_SEARCH_SUGGESTION_BLOCK` | | Suggestion block name on the widget |
| `SITECORE_SEARCH_PREVIEW_WIDGET_ID` | | Preview-search widget (falls back to the main widget) |
| `SITECORE_SEARCH_GEO_ATTRIBUTE` | | Attribute typed `geo`; enables "Near me" |
| `SITECORE_SEARCH_EDGE_URL` | | Only for a non-default Edge endpoint |

All are read on the **server** only (`lib/sitecore-search/client.ts`). The browser receives the context ID and site name (needed by the browser SDK for events and public by nature) plus widget/entity ids, via props from the root layout.

### 2. Link your Context ID to your Search instance

> **This can't be done in code.** Your Edge Context ID must contain a search resource. Raise a support case in the Sitecore Cloud Portal asking for the context ID to be linked to your Search instance (DEV → DEV, PROD → PROD). Until then `getWidgetData` fails with *"The sitecoreContextId does not contain a search resource"*.

### 3. Restart

`npm run dev` — the demo banner disappears and requests go to Sitecore.

---

## How it works

```
Browser                                   Next.js server                         Sitecore
───────                                   ──────────────                         ────────
URL state (q, page, sort, f.*, lang, near)
  │  router.replace (useOptimistic)
  ▼
/search  (Server Component) ──────────▶ searchExperience(state, ctx)
                                           ensureCloudSdk() — once per process
                                           CloudSDK(...).addEvents().addSearch()
                                           buildSearchRequest() → SearchWidgetItem
                                           getWidgetData(...) ──────────────────▶ Search API
                                           mapSearchResponse(widgets[0]) ◀───────
  ◀──────── RSC payload (results)
SearchExperience renders, fires widgetView (if consented) ─────────────────────▶ Events API

Typing ─▶ /api/preview (debounced, abortable) ─▶ previewSearch() ─────────────▶ Search API
```

- **One fetch per state change.** The server component fetches; the client doesn't refetch the same state.
- **Server SDK init.** `getWidgetData` from `@sitecore-cloudsdk/search/server` requires `CloudSDK(...).addEvents().addSearch().initialize()` first (otherwise `IE-0018/IE-0019`). Settings are process-wide, so `ensureCloudSdk()` initializes once with `enableServerCookie: false`.
- **Outages aren't "no results".** The SDK resolves `null` on network/parse errors; `search.ts` turns that (and error payloads without `widgets`) into a `SearchUnavailableError` → 502 from `/api/search`, error message on the page.
- **`/api/search`** remains available for other clients (mobile, widgets) and returns the same JSON model.

### The one-door rule

| Concern | Only file allowed to touch it |
| --- | --- |
| `process.env` | `lib/sitecore-search/client.ts` |
| Cloud SDK (server, data) | `lib/sitecore-search/search.ts` (`server-only`) |
| Cloud SDK (browser init) | `components/CloudSDKProvider.tsx` |
| Cloud SDK (browser events) | `lib/sitecore-search/events.ts` |
| Request shape | `lib/sitecore-search/request.ts` (pure, unit-tested against real SDK DTOs) |
| Response shape | `lib/sitecore-search/response.ts` |

Components and hooks only depend on app-owned types in `lib/sitecore-search/types.ts`.

---

## Events and consent

Sitecore recommends initializing the Cloud SDK and setting cookies only after the visitor consents. Here:

1. `ConsentBanner` (POC) writes `sc_search_consent=granted|denied`. Replace it with your CMP and call `setConsent()` from `useConsent()`.
2. On `granted`, `CloudSDKProvider` runs `CloudSDK({ enableBrowserCookie: true }).addEvents().addSearch().initialize()`; this creates the **`sc_cid`** cookie (renamed from `sc_{contextId}` in SDK 0.6).
3. Trackers in `events.ts` are no-ops until then and never throw into the UI.

| Event | Fired when | Notable fields |
| --- | --- | --- |
| `pageView` | A result set for a new URL state renders | `language` from the selected locale, `searchData` |
| `widgetView` | Results render | `entities[]` (real entity type), `request.pageNumber/pageSize/totalResults` |
| `widgetItemClick` | Result (or preview hit) clicked | `itemPosition` absolute across pages; navigation waits ≤300 ms |
| `widgetFacetClick` | A facet value is **selected** | real `facetPosition` / `valuePosition`, labels, value id |
| `widgetSuggestionClick` | Suggestion picked | suggestion block, text, position |
| `entityView` | Call `trackEntityView()` on your detail page | |

Pagination is reported through `widgetView` (`pageNumber`), not `widgetNavigationClick`, which is meant for navigation widgets.

---

## Project structure

```
app/
  layout.tsx               # Reads config + consent cookie, mounts CloudSDKProvider + ConsentBanner
  search/page.tsx          # Server Component: parses URL, fetches from Sitecore, renders SearchExperience
  api/search/route.ts      # JSON search endpoint (502 on Sitecore failure)
  api/preview/route.ts     # Preview search (POC)
components/
  CloudSDKProvider.tsx     # Browser SDK init after consent + useConsent()
  ConsentBanner.tsx        # POC banner
  search/                  # SearchBox, SearchFacets, SearchSort, SearchPagination, SearchResults,
                           # ActiveFilters, GeoFilterControl, LocaleSwitch, SearchExperience
hooks/
  useSearchState.ts        # URL ↔ state, optimistic updates
  usePreviewSearch.ts      # Debounced, abortable preview requests
  useTrackingReady.ts      # Subscribes to SDK readiness
lib/sitecore-search/
  client.ts  search.ts  request.ts  response.ts  events.ts  consent.ts
  sort.ts  url.ts  mock-data.ts  types.ts  index.ts (isomorphic barrel)
lib/server/request-context.ts   # cookies → { browserId, pageUri }
tests/                     # Vitest: real SDK with stubbed fetch, mappers, events, components
e2e/                       # Playwright: search, facets, sort, paging, geo, preview, consent
```

---

## Testing

- `tests/lib/search.test.ts` runs the **real Cloud SDK** with `fetch` stubbed and asserts the exact request body sent to Sitecore (facet ids, sort order, offset, locale, `user.uuid`, geo filter) and the mapping of a `widgets[]` response.
- `tests/lib/request.test.ts` builds real `SearchWidgetItem` DTOs from app state.
- `tests/lib/events.test.ts` verifies consent gating and every event payload.
- `e2e/search.spec.ts` covers the whole UI against mock data.

---

## Upgrading notes (0.1 → 0.2)

- Sort URL tokens changed from `name__desc` to `name:desc` (old links still parse).
- Facet URL values are now facet value **ids** (`facetid_…`) instead of display text.
- `/api/config` was removed; settings flow from the layout as props.
- `setSearchConsent()` is replaced by `useConsent().setConsent()`.
- Tailwind 4: tokens live in `app/globals.css` under `@theme`; `tailwind.config.js` is gone.
- Next 16: `next lint` is gone → `npm run lint` runs ESLint directly.

---

## License

MIT
