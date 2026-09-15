import type { SearchExperienceResult, SearchState } from './types';

const TOPICS = [
  'Getting started with Sitecore Search',
  'Sitecore Search facets',
  'Sitecore Search events',
  'SitecoreAI and XM Cloud',
  'Next.js App Router patterns',
  'Cloud SDK reference',
  'Sitecore Search pagination',
  'Sitecore Search sorting',
  'Sitecore Search suggestions',
  'Sitecore Search personalization',
  'Sitecore Search analytics',
  'Sitecore Search widget configuration',
  'Sitecore Search entity schema',
  'Sitecore Search indexing',
  'Sitecore Search query syntax',
  'Sitecore Search ranking',
  'Sitecore Search filters',
  'Sitecore Search geo search',
  'Sitecore Search range facets',
  'Sitecore Search multi-language',
  'Sitecore Search consent',
  'Sitecore Search CEC dashboard',
  'Sitecore Search A/B testing',
  'Sitecore Search MLT recommendations',
  'Sitecore Search affinity',
  'Sitecore Search RFM scoring',
  'Sitecore Search API keys',
  'Sitecore Search Edge context',
  'Sitecore Search Cloud Portal',
  'Sitecore Search troubleshooting',
];

const ALL_ITEMS = TOPICS.map((title, i) => ({
  id: String(i + 1),
  title,
  description: `Documentation and reference for "${title}".`,
  url: `/docs/search/${i + 1}`,
}));

export function getMockResult(state: SearchState): SearchExperienceResult {
  const q = state.keyphrase.toLowerCase().trim();

  // Normalize the locale tag for display consistency
  const localeTag = `${state.locale.language}-${state.locale.country}`.toLowerCase();

  const filtered = q
    ? ALL_ITEMS.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q),
      )
    : ALL_ITEMS;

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
    facets: [
      {
        name: 'type',
        label: 'Content type',
        values: [
          { value: 'doc', label: 'Documentation', count: localized.length },
        ],
      },
    ],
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