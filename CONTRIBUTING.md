# Contribution Proposal: `sitecore-search-nextjs-search-experience`

## Problem

Sitecore's current guidance for connecting Sitecore Search to a Next.js app
(XM Cloud / SitecoreAI) points developers to the **Cloud SDK**
(`@sitecore-cloudsdk/search`, `@sitecore-cloudsdk/events`, `@sitecore-cloudsdk/core`)
— `SearchWidgetItem`, `getWidgetData`, `Context`, facets, sorting, and click/view
events. The docs cover each capability in isolation with single-file,
"paste this into `page.tsx`" snippets (e.g. *Create a search results page*,
*Facets*, *Sorting content*, *Adding suggestions*, *Set up VIEW events*).

What's missing is a reference showing how those pieces fit together in a real
app: where SDK calls should live, how search/facets/sort/pagination/suggestions
compose in one experience, how to keep UI components testable without a live
Sitecore Search tenant, and how to structure the integration so it survives an
SDK upgrade or a config change without touching every component.

## Proposed solution

A reference Next.js **App Router** application demonstrating a complete,
maintainable Sitecore Search integration — not just a UI demo, but a
structural example: presentational components, a thin SDK-facing data layer,
app-owned TypeScript models decoupled from the SDK's raw response shapes, and
tests that exercise real integration logic with the SDK mocked.

## Scope of this MVP

**In scope:**
- Search, keyphrase suggestions, facets, sorting, and pagination against a
  single Sitecore Search widget, built on `SearchWidgetItem` + `getWidgetData`.
- Loading / empty / error states in the results UI.
- Event tracking: page view, result click, facet click, suggestion click,
  entity view — via the SDK's real (structured, not simplified) event
  function signatures.
- A `lib/sitecore-search` layer with a hard boundary: `search.ts` is the only
  module that imports `@sitecore-cloudsdk/search`, `events.ts` is the only
  module that imports `@sitecore-cloudsdk/events`, `client.ts` is the only
  module that reads `process.env` for Sitecore Search settings.
- App-owned TypeScript models (`lib/sitecore-search/types.ts`) that the UI
  layer depends on instead of the SDK's raw DTOs, so a response-shape change
  or SDK upgrade is contained to one file.
- A local mock-data fallback so the app is runnable and demoable
  (`npm run dev`) before anyone has real Sitecore Search credentials.
- Unit tests for the config layer, the SDK-mapping layer (SDK mocked via
  `vi.mock`), and every presentational component (Testing Library).
- `.env.example`, README explaining the structure and the SDK's real response
  shapes, MIT license.

**Explicitly out of scope for v0.1** (left as clearly labeled follow-ups):
- Server-side rendering of initial search results (this MVP fetches
  client-side, matching the docs' current App Router examples; SSR via
  `@sitecore-cloudsdk/search/server` in a route handler is a natural follow-up).
- Personalization (`SearchPersonalizationOptions`) and ranking boosts.
- Multi-widget pages (e.g. a preview-search widget separate from the main
  results widget).
- Range facets and geo filters.
- i18n / multi-locale search context beyond a single configured locale.

## Why this is a good contribution

- **Fills a real, current gap** — the docs recommend the Cloud SDK for exactly
  this scenario (Search + Next.js + XM Cloud/SitecoreAI) but don't show the
  pieces assembled into one maintainable app.
- **Verified against the SDK's actual types, not docs prose.** Every request
  and response shape here (`FacetOptions`, `SearchSortOptions`,
  `SearchEndpointResponse`, the event params interfaces) was checked against
  `@sitecore-cloudsdk/search`'s own `.d.ts` files, and the project builds
  (`next build`) and type-checks (`tsc --noEmit`) clean against them. A few of
  these shapes are non-obvious from the docs alone — e.g. sort *direction*
  isn't in the response, facet values are labeled `text` not `label`,
  suggestions come back keyed by Suggestion Block name — and are called out
  explicitly in the README so the next person doesn't have to rediscover them.
- **Demonstrates structure, not just usage.** The presentational/data-layer
  split is the actual deliverable: it's what makes the components testable
  without a live tenant and what contains the blast radius of an SDK change.
- **Runnable without credentials**, so a reviewer can `npm install && npm run
  dev` and see a working search experience immediately.

## Suggested next PRs (post-MVP)

1. Server-side initial render using `@sitecore-cloudsdk/search/server` in a
   route handler or Server Component data fetch, with client-side
   interactivity layered on top.
2. Personalization and ranking options, wired through the same `search.ts`
   boundary.
3. A second, separate preview-search widget example (distinct `rfk_id` from
   the main results widget) to show multi-widget composition.
4. Integration test suite gated behind an env flag, run against a real
   sandbox tenant in CI (secrets permitting).
