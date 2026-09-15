import type { SearchExperienceResult, SearchState } from './types';

const ALL_ITEMS = [
  {
    id: '1',
    title: 'Getting started with Sitecore Search',
    description: 'An introduction to Sitecore Search and the Cloud SDK.',
    url: '/docs/search/getting-started',
  },
  {
    id: '2',
    title: 'Sitecore Search facets',
    description: 'How to model and render facets in a Next.js app.',
    url: '/docs/search/facets',
  },
  {
    id: '3',
    title: 'Sitecore Search events',
    description: 'Track pageView, widgetItemClick, and entityView.',
    url: '/docs/search/events',
  },
  {
    id: '4',
    title: 'SitecoreAI and XM Cloud',
    description: 'How Sitecore Search fits into the SitecoreAI stack.',
    url: '/docs/sitecoreai',
  },
  {
    id: '5',
    title: 'Next.js App Router patterns',
    description: 'RSC, route handlers, and streaming for content sites.',
    url: '/docs/nextjs/app-router',
  },
  {
    id: '6',
    title: 'Cloud SDK reference',
    description: 'The @sitecore-cloudsdk packages and their APIs.',
    url: '/docs/sdk',
  },
];

export function getMockResult(state: SearchState): SearchExperienceResult {
  const q = state.keyphrase.toLowerCase().trim();
  const localeTag = `${state.locale.language}-${state.locale.country}`;

  const filtered = q
    ? ALL_ITEMS.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q),
      )
    : ALL_ITEMS;

  // Simulate locale-scoped results: append locale to titles in non-default locales
  const localized =
    localeTag === 'en-us'
      ? filtered
      : filtered.map((i) => ({ ...i, title: `[${localeTag}] ${i.title}` }));

  const start = (state.page - 1) * state.pageSize;
  const items = localized.slice(start, start + state.pageSize);

  return {
    items,
    total: localized.length,
    page: state.page,
    pageSize: state.pageSize,
    facets: [],
    sortChoices: [
      { name: 'relevance', label: 'Relevance' },
      { name: 'title_asc', label: 'Title (A–Z)' },
      { name: 'title_desc', label: 'Title (Z–A)' },
    ],
    suggestions: q
      ? localized
          .filter((i) => i.title.toLowerCase().includes(q))
          .slice(0, 5)
          .map((i) => ({ text: i.title, freq: 1 }))
      : [],
  };
}