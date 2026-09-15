# Sitecore Search — Next.js Search Experience

A reusable **Next.js App Router** search experience built on the **Sitecore Search Cloud SDK** — search, keyphrase suggestions, facets, sorting, pagination, multi-language, empty/error/loading states, and full Search event tracking, with a clean separation between Sitecore Search configuration and UI.

This is a **reference implementation**, not just a demo. It shows how to structure a maintainable Sitecore Search integration in a real Next.js app: where SDK calls live, how to keep credentials server-side, how to keep components testable without the SDK, how to implement the full event funnel, and how to extend it safely.

[![CI](https://github.com/uday0508/sitecore-search-nextjs-search-experience/actions/workflows/ci.yml/badge.svg)](https://github.com/uday0508/sitecore-search-nextjs-search-experience/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-App%20Router-black)
![Sitecore Cloud SDK](https://img.shields.io/badge/Sitecore-Cloud%20SDK-red)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v3-38bdf8)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## Why this exists

Sitecore's current docs for connecting Search to a Next.js app (XM Cloud / SitecoreAI) point to the **Cloud SDK** (`@sitecore-cloudsdk/search`, `@sitecore-cloudsdk/events`, `@sitecore-cloudsdk/core`) — `SearchWidgetItem`, `getWidgetData`, `Context`, facets, sorting, and click/view events. But most of the docs' code samples are single-file, "paste this into `page.tsx`" snippets. There isn't a reference showing how those pieces fit together in a real app:

- Where the SDK calls live
- How to keep credentials server-side with a Route Handler proxy
- How facets, sort, pagination, suggestions, and locale compose
- How to keep components testable without a live Sitecore Search tenant
- How to implement the full event funnel Sitecore Search expects
- How to avoid ever committing credentials

This repo fills that gap.

---

## Features

| Feature | Where |
| --- | --- |
| **Search** | `SearchBox` (input) → `SearchExperience` → `/api/search` → `lib/sitecore-search/search.ts` |
| **Suggestions** | Debounced dropdown backed by a configured Suggestion Block |
| **Facets** | `SearchFacets`, request-all with `{ all: true }` |
| **Sorting** | `SearchSort`, mapped from SDK `sort.choice` |
| **Pagination** | `SearchPagination`, URL-driven with event tracking |
| **Multi-language** | `LocaleSwitch`, URL-driven `?lang=xx-YY` |
| **States** | `SearchResults` handles loading / empty / error / results |
| **URL as source of truth** | `hooks/useSearchState.ts` — `q`, `page`, `sort`, `lang`, `f.*` facets |
| **RSC initial fetch** | `app/search/page.tsx` — first paint is content, not a skeleton |
| **Route Handler proxy** | `app/api/search/route.ts` — credentials never reach the browser |
| **Full event funnel** | `lib/sitecore-search/events.ts` — 7 events, consent-gated |
| **TypeScript models** | `lib/sitecore-search/types.ts` — app-owned, SDK-decoupled |
| **Tailwind UI** | All presentational components styled with Tailwind, no CSS-in-JS |
| **Credentials never committed** | `.env.example` + `.gitignore` |
| **Tests without a tenant** | SDK mocked via `vi.mock`, presentational components tested independently |
| **Storybook** | `*.stories.tsx` for every presentational component, a11y addon enabled |
| **Playwright E2E** | `e2e/search.spec.ts` runs against mock data, wired into CI |

---

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000/search?q=sitecore](http://localhost:3000/search?q=sitecore).

**Without configuration, `/search` runs on local demo data** (`lib/sitecore-search/mock-data.ts`) so you can explore the UI immediately — no Sitecore Search tenant required.

Other useful scripts:

```bash
npm run storybook       # Component explorer at http://localhost:6006
npm run test            # Unit + component tests (Vitest)
npm run test:e2e        # Playwright E2E against mock data
npm run typecheck       # tsc --noEmit
npm run build           # Production build
```

---

## Connecting a real Sitecore Search tenant

### Step 1 — Configure environment variables

Copy `.env.example` to `.env.local` and fill in:

```bash
# Server-only (preferred — used by the Route Handler proxy)
SITECORE_SEARCH_EDGE_CONTEXT_ID=
SITECORE_SEARCH_SITE_NAME=
SITECORE_SEARCH_WIDGET_ID=
SITECORE_SEARCH_ENTITY=
SITECORE_SEARCH_SUGGESTION_BLOCK=default

# Optional — public aliases still supported for backward compatibility
NEXT_PUBLIC_SITECORE_SEARCH_EDGE_CONTEXT_ID=
NEXT_PUBLIC_SITECORE_SEARCH_SITE_NAME=
NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID=
NEXT_PUBLIC_SITECORE_SEARCH_ENTITY=
NEXT_PUBLIC_SITECORE_SEARCH_SUGGESTION_BLOCK=
```

Where to find these values:

- **Sitecore Cloud Portal** → your project → Admin → API Access: `EDGE_CONTEXT_ID`, `SITE_NAME`
- **Sitecore Search CEC** → Developer Resources: `WIDGET_ID`, `ENTITY`, `SUGGESTION_BLOCK`

`.env.local` is git-ignored. `.env.example` contains only placeholders — no credentials are ever committed.

### Step 2 — Link your Context ID to your Search instance (required)

> **⚠️ This step cannot be done in code.**
>
> For the Cloud SDK `search` package to work, your **Edge Context ID must contain a search resource**. By default, it does not.
>
> **Create a support case in the Sitecore Cloud Portal** requesting that your Edge Context ID be linked to your Sitecore Search instance. Specify the environment (e.g., DEV context ID → DEV Search instance).
>
> Until this is done, `getWidgetData` calls will fail with:
>
> ```
> 404 NotFound — "The sitecoreContextId does not contain a search resource"
> ```

### Step 3 — Restart

```bash
npm run dev
```

`lib/sitecore-search/client.ts` detects the configuration and `SearchExperience` automatically switches from mock data to live Sitecore Search queries routed through `/api/search`.

---

## Project structure

```
sitecore-search-nextjs-search-experience/
│
├── app/
│   ├── globals.css              # Tailwind directives
│   ├── layout.tsx               # Mounts CloudSDKProvider, imports globals.css
│   ├── page.tsx
│   ├── api/
│   │   ├── config/route.ts      # Exposes only browser-safe config
│   │   └── search/route.ts      # Proxies Sitecore Search — credentials stay server-side
│   └── search/
│       └── page.tsx             # RSC shell — parses searchParams, prefetches page 1
│
├── components/
│   ├── CloudSDKProvider.tsx     # Initializes Cloud SDK once, client-side
│   └── search/
│       ├── LocaleSwitch.tsx            # Language selector
│       ├── SearchBox.tsx               # Input + debounced suggestions (ARIA combobox)
│       ├── SearchFacets.tsx            # Facet checkboxes
│       ├── SearchSort.tsx              # Sort dropdown
│       ├── SearchPagination.tsx        # URL-driven pagination
│       ├── SearchResults.tsx           # Loading / error / empty / results states
│       ├── SearchSkeleton.tsx          # Suspense fallback
│       ├── SearchExperience.tsx        # Owns state, wires data + tracking
│       └── *.stories.tsx               # Storybook stories
│
├── e2e/
│   └── search.spec.ts           # Playwright E2E against mock data
│
├── hooks/
│   └── useSearchState.ts        # URL ↔ state, single source of truth
│
├── lib/
│   └── sitecore-search/
│       ├── client.ts            # ONLY place that reads process.env
│       ├── search.ts            # ONLY module that imports @sitecore-cloudsdk/search (data)
│       ├── events.ts            # ONLY module that imports @sitecore-cloudsdk/search (events) + events
│       ├── search-client.ts     # Browser wrapper that calls /api/search
│       ├── url.ts               # parse / serialize SearchState
│       ├── mock-data.ts         # Local fallback when Search isn't configured
│       └── types.ts             # App-owned models, decoupled from SDK shapes
│
├── tests/
│   ├── lib/                     # SDK is mocked
│   └── components/              # Presentational component tests
│
├── docs/
│   └── ARCHITECTURE.md
│
├── .env.example
├── .github/workflows/ci.yml
├── .storybook/
│   ├── main.ts
│   └── preview.ts
├── playwright.config.ts
├── tailwind.config.ts
├── postcss.config.mjs
├── next.config.mjs
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

---

## The one-door rule

Every third-party SDK gets **exactly one door** into the app. If Sitecore ships a breaking change, or you swap Sitecore Search for another backend, one file changes.

| Concern | Only file allowed to touch it |
| --- | --- |
| `process.env` | `lib/sitecore-search/client.ts` |
| `@sitecore-cloudsdk/core` | `components/CloudSDKProvider.tsx` |
| `@sitecore-cloudsdk/search` (data) | `lib/sitecore-search/search.ts` |
| `@sitecore-cloudsdk/search` (events) | `lib/sitecore-search/events.ts` |
| `@sitecore-cloudsdk/events` | `lib/sitecore-search/events.ts` |
| Browser → Search HTTP calls | `lib/sitecore-search/search-client.ts` + `app/api/search/route.ts` |

Everything else — components, hooks, tests — depends on **app-owned types** (`lib/sitecore-search/types.ts`), never on SDK shapes.

---

## Security model

- **Credentials live in server-only env vars** (`SITECORE_SEARCH_*`).
- **The browser never sees the SDK.** All search requests go through `/api/search`.
- **`/api/config`** exposes only what the browser legitimately needs for the Cloud SDK init (Edge Context ID and site name — both are public-safe by design).
- **`.env.local` is git-ignored.** `.env.example` contains only placeholders.

---

## Event funnel

Sitecore Search expects this sequence. All events are gated behind a consent flag and live in `lib/sitecore-search/events.ts`.

| Event | Fired when |
| --- | --- |
| `pageView` | URL `q` / `page` / `facets` / `lang` committed (not on every keystroke) |
| `widgetView` | Search results render for the current query |
| `widgetItemClick` | User clicks a result |
| `widgetFacetClick` | User toggles a facet |
| `widgetSuggestionClick` | User picks a suggestion |
| `widgetNavigationClick` | User clicks pagination |
| `entityView` | Result detail page loads |

**Do not** fire `pageView` on suggestion keystrokes — it inflates CEC metrics and pollutes learning signals.

### Consent gating

All events pass through `events.ts`, which checks a `consentGranted` flag before calling the SDK. Wire `setSearchConsent(true)` from your CMP (OneTrust, Cookiebot, etc.). This is **not optional** for GDPR/CCPA deployments.

---

## Multi-language

Search state carries a `locale` (`{ language, country }`) that is URL-serialized as `?lang=xx-YY`:

- `hooks/useSearchState.ts` provides `setLocale()`
- `components/search/LocaleSwitch.tsx` renders the picker
- `lib/sitecore-search/url.ts` parses `lang` and defaults to `en-US`
- `lib/sitecore-search/search.ts` passes `state.locale` into the SDK's `Context`

The default list includes `en-US`, `en-GB`, `fr-FR`, `de-DE`, `ja-JP`. To add a language, edit the `LOCALES` array in `LocaleSwitch.tsx` and (optionally) wire your CMS locale routing.

---

## Architecture notes

### URL is the source of truth

Search state (`q`, `page`, `sort`, `lang`, `f.*` facets) lives in the URL, not in React state. Reasons:

1. **Shareable / bookmarkable** — users can paste a search URL to a colleague.
2. **SEO** — search result pages are indexable.
3. **Analytics fidelity** — `pageView` fires on real navigations, so CEC attribution is correct.
4. **Back / forward works** — free from the platform.
5. **RSC initial fetch** — the server component reads `searchParams` and prefetches page 1, so first paint is content, not a spinner.

React state remains only for *ephemeral* UI (suggestion dropdown open, input value before debounce commits).

### A note on the Cloud SDK's real shapes

A few things the SDK does differently than you might expect from a quick skim of the docs:

- **Sort responses don't include direction.** `getWidgetData` returns sort choices as `{ name, label }` only; ascending/descending is something *you* request. This repo expands each response choice into a labeled "(A–Z)" / "(Z–A)" pair — see `mapSortChoices` in `lib/sitecore-search/search.ts`.
- **Facet values use `text`, not `label`** in the raw response (`FacetValueResponse.text`) — mapped to this repo's `label` field.
- **Suggestions come back keyed by Suggestion Block name:** `{ [blockName]: Array<{ text, freq }> }`, not a flat array. You request one block via `suggestion: [{ name, max }]` on the same `SearchWidgetItem`.
- **`content` items in the response are typed `unknown[]`** by the SDK. `mapContentItem` reads conventional fields defensively and keeps the rest in `attributes`.
- **`SearchSortOptions` requires a `value` array**, not a top-level `name`. Use `widget.sort = { value: [{ name }] }`.
- **`FacetOptions` requires at least one item.** Use `{ all: true }` to request everything.
- **`Context` expects a nested `locale` object** in its constructor: `new Context({ locale: { language: 'en', country: 'us' } })`.
- **Event functions take a single structured params object**, and `widgetItemClick` requires a full `request` payload (`keyword`, `numResults`, `totalResults`, `numRequested`) plus an `entity` object `{ entity, id }`.
- **Search event functions come from `@sitecore-cloudsdk/search/browser`**, not `@sitecore-cloudsdk/events/browser`. Only `pageView` and generic events come from the events package.

---

## Testing

```bash
npm test              # Unit + component tests (Vitest)
npm run test:watch    # Watch mode
npm run test:e2e      # Playwright E2E (mocks the SDK via /api/search)
npm run test:e2e:ui   # Playwright UI mode
npm run typecheck     # tsc --noEmit
npm run build         # Full Next.js production build
```

Every SDK-touching module is tested with the SDK mocked via `vi.mock('@sitecore-cloudsdk/search/browser', ...)`, so unit tests run with **no network access and no real Sitecore Search credentials**. Playwright E2E runs against the **mock-data fallback**, so it also requires no tenant.

---

## Storybook

```bash
npm run storybook        # Dev at http://localhost:6006
npm run build-storybook  # Static build
```

All presentational components have stories under `components/search/*.stories.tsx`. The `@storybook/addon-a11y` addon runs accessibility checks per story.

---

## Styling

Tailwind CSS v3. Config:

- `tailwind.config.ts` — content paths, custom `sc` color tokens (Sitecore red accent)
- `postcss.config.mjs` — `tailwindcss` + `autoprefixer`
- `app/globals.css` — the three `@tailwind` directives

All presentational components use Tailwind classes. No inline styles, no CSS-in-JS.

---

## Contributing

Issues and PRs welcome. Please:

1. Add or update tests for any behavior change.
2. Run `npm test`, `npm run test:e2e`, `npm run typecheck`, and `npm run build` before submitting.

See `CONTRIBUTION.md` for details.

---

## License

MIT
