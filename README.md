# Sitecore Search + Next.js App Router

A small, open-source reference implementation for building a Sitecore Search experience in a Next.js App Router application using the Sitecore Cloud SDK.

The project demonstrates a practical flow:

1. Read the search phrase.
2. Request a Search widget from Sitecore Search.
3. Render indexed content.
4. Request and apply facet filters.
5. Paginate using Search offsets.
6. Track widget views.
7. Track result clicks.
8. Track facet clicks.

> This is a reference implementation, not a drop-in replacement for a SitecoreAI application. The Cloud SDK is intended for compatible Content SDK/JSS Next.js applications connected to SitecoreAI. Use the project as a focused example and adapt it to the SDK version used by your SitecoreAI application.

## Why this project exists

A common implementation starts with a Search API request and stops when results appear on the page. A production search experience also needs interaction tracking, reusable request construction, error handling, facet state, pagination and a clear boundary between Sitecore Search configuration and application code.

This repository focuses on that complete developer workflow.

## Compatibility

The implementation targets the Sitecore Cloud SDK `0.6.x` Search package and a Next.js App Router application.

Before using the code in an existing SitecoreAI project, check the Cloud SDK version already used by that application. Sitecore recommends keeping the Cloud SDK packages on the same compatible version as the application.

Official documentation:

- Cloud SDK Search: https://doc.sitecore.com/sdk/en/developers/006/cloud-sdk/cloud-sdk-search.html
- Search experiences: https://doc.sitecore.com/sdk/en/developers/006/cloud-sdk/ideas-for-search-experiences.html
- Create a search results page: https://doc.sitecore.com/sdk/en/developers/006/cloud-sdk/create-a-search-results-page.html
- Search events: https://doc.sitecore.com/sdk/en/developers/006/cloud-sdk/sitecore-search-events.html
- Sitecore Search integration methods: https://doc.sitecore.com/search/en/developers/search-developer-guide/integration-methods.html

## Prerequisites

You need:

- A compatible SitecoreAI project.
- A Content SDK or JSS Next.js application connected to SitecoreAI.
- Sitecore Search configured for the project.
- A published Search widget.
- The widget RFK ID.
- The entity used by the widget.
- Node.js version supported by your SitecoreAI/JSS application.

Sitecore's current Cloud SDK documentation notes that compatible JSS Next.js applications are required for the Cloud SDK and recommends checking the Cloud SDK version already present in the application before adding packages.

## 1. Clone

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd sitecore-search-nextjs-search-experience
```

## 2. Install

```bash
npm install
```

## 3. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Set:

```env
NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID=rfkid_your_widget_id
NEXT_PUBLIC_SITECORE_SEARCH_ENTITY=content
NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID=your_context_id
NEXT_PUBLIC_SITECORE_SITE_NAME=your_site_name
NEXT_PUBLIC_SITECORE_SEARCH_PAGE_SIZE=10
```

Do not commit real environment values.

## 4. Run

```bash
npm run dev
```

Open:

```text
http://localhost:3000/search
```

## Sitecore Search configuration

The code expects a Search widget to already exist and be published in Sitecore Search.

The RFK ID is supplied through:

```env
NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID=rfkid_...
```

The entity is supplied through:

```env
NEXT_PUBLIC_SITECORE_SEARCH_ENTITY=content
```

The implementation requests:

- `id`
- `title`
- `name`
- `description`
- `subtitle`
- `url`
- `image_url`
- `type`
- `source_id`

Change these attributes to match the entity attributes configured in your Search index.

The application requests all configured facets with:

```ts
facet: {
  all: true
}
```

For larger implementations, prefer requesting only the facet types the page actually needs.

## Search request

The main request is implemented in:

```text
lib/sitecore-search/query.ts
```

The request uses `SearchWidgetItem` and `getWidgetData`.

The important parts are:

```ts
const widget = new SearchWidgetItem(entity, widgetId, {
  content: {
    id: {},
    title: {},
    description: {},
    url: {}
  },
  limit,
  offset,
  query: {
    keyphrase
  },
  facet: {
    all: true
  }
});
```

The request is then passed to:

```ts
getWidgetData(
  new WidgetRequestData([widget]),
  context
);
```

## Facets

Facet values returned by Sitecore Search are normalized into the application model in:

```text
lib/sitecore-search/normalize.ts
```

Selected values are applied through the Search widget's facet filtering configuration.

The implementation uses `ComparisonFacetFilter` for selected facet values.

For production applications, use facet IDs where appropriate and follow the facet configuration already published in Sitecore Search.

## Search events

The example intentionally includes Search event tracking.

### Widget view

When results are displayed:

```ts
widgetView(...)
```

is sent.

### Result click

When a visitor clicks a Search result:

```ts
widgetItemClick(...)
```

is sent.

### Facet click

When a visitor selects a facet:

```ts
widgetFacetClick(...)
```

is sent.

These events are handled in:

```text
lib/sitecore-search/events.ts
```

This is important because Search analytics are not just about the request/response. The interaction events provide Search with information about how visitors use the search experience.

## Architecture

```text
Next.js App Router
        |
        +-- SearchExperience
        |       |
        |       +-- Search state
        |       +-- Facet state
        |       +-- Pagination
        |       +-- Result rendering
        |
        +-- sitecore-search/query.ts
        |       |
        |       +-- SearchWidgetItem
        |       +-- WidgetRequestData
        |       +-- Context
        |       +-- getWidgetData
        |
        +-- sitecore-search/normalize.ts
        |       |
        |       +-- Search response -> application model
        |
        +-- sitecore-search/events.ts
                |
                +-- widgetView
                +-- widgetItemClick
                +-- widgetFacetClick
```

## Project structure

```text
app/
  page.tsx
  search/
    page.tsx

components/
  search/
    SearchExperience.tsx

lib/
  sitecore-search/
    events.ts
    normalize.ts
    query.ts
    types.ts

tests/
  normalize.test.ts
  query-options.test.ts
```

## Testing

Run:

```bash
npm test
```

The tests focus on application-owned behavior such as response normalization. The Search SDK itself is not mocked as a fake Sitecore service.

For integration testing, connect the project to a real Sitecore Search widget in a compatible SitecoreAI application.

## Build

```bash
npm run build
```

## Lint

```bash
npm run lint
```

## Important implementation notes

### Keep SDK versions aligned

Do not blindly copy the dependency versions into an existing SitecoreAI project.

Check the Cloud SDK version already used by the application and install compatible `core`, `events`, and `search` packages.

### Search configuration remains in Sitecore Search

The application should not try to recreate Search configuration that belongs in CEC.

Examples include:

- Entities
- Sources
- Attributes
- Widgets
- Facet definitions
- Ranking configuration
- Search rules

The frontend consumes the published widget configuration.

### Do not expose secrets

The example only contains public configuration values.

Never commit:

- API secrets
- private credentials
- authentication tokens
- production environment files

## License

MIT.

## Author

Add your GitHub profile and contact information here.

## Contributing

Pull requests are welcome for:

- Additional Search event examples
- Better accessibility
- Additional facet patterns
- Sorting examples
- Suggestion UI
- Improved tests
- Documentation improvements
