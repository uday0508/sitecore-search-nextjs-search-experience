/**
 * Local, in-memory demo data. Used ONLY as a fallback when Sitecore Search
 * environment variables are not configured (see `client.ts`), so this
 * project is runnable and demoable (`npm run dev`) before anyone has real
 * Sitecore Search credentials.
 *
 * This module is never used once `isSitecoreSearchConfigured()` returns true.
 */
import { SearchExperienceResult, SearchFacet, SearchQueryParams, SearchResultItem, SortChoice } from './types';

const DEMO_ITEMS: SearchResultItem[] = Array.from({ length: 42 }, (_, i) => {
  const categories = ['Guides', 'Blog', 'Product', 'Case Study'];
  const category = categories[i % categories.length];
  return {
    id: `demo-${i + 1}`,
    title: `${category} article #${i + 1}`,
    description: `Sample description for demo result ${i + 1}. Replace this with real Sitecore Search data by configuring .env.local.`,
    url: '#',
    imageUrl: undefined,
    attributes: { category },
  };
});

const DEMO_FACETS: SearchFacet[] = [
  {
    name: 'category',
    label: 'Category',
    values: [
      { id: 'guides', label: 'Guides', count: 11 },
      { id: 'blog', label: 'Blog', count: 11 },
      { id: 'product', label: 'Product', count: 10 },
      { id: 'case-study', label: 'Case Study', count: 10 },
    ],
  },
];

const DEMO_SORT_CHOICES: SortChoice[] = [
  { name: 'title', label: 'Title (A–Z)', order: 'asc' },
  { name: 'title', label: 'Title (Z–A)', order: 'desc' },
];

/** Simulates network latency so loading states are visible in the demo. */
function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchMockSearchResults(params: SearchQueryParams): Promise<SearchExperienceResult> {
  await delay(250);

  let items = DEMO_ITEMS;

  if (params.keyphrase.trim()) {
    const needle = params.keyphrase.trim().toLowerCase();
    items = items.filter((item) => item.title.toLowerCase().includes(needle));
  }

  const selectedCategories = params.selectedFacets.category;
  if (selectedCategories?.length) {
    items = items.filter((item) => selectedCategories.includes(String(item.attributes.category).toLowerCase().replace(' ', '-')));
  }

  if (params.sortName === 'title') {
    items = [...items].sort((a, b) =>
      params.sortOrder === 'desc' ? b.title.localeCompare(a.title) : a.title.localeCompare(b.title),
    );
  }

  const totalItems = items.length;
  const start = (params.page - 1) * params.itemsPerPage;
  const pageItems = items.slice(start, start + params.itemsPerPage);

  return {
    items: pageItems,
    totalItems,
    facets: DEMO_FACETS,
    sortChoices: DEMO_SORT_CHOICES,
    suggestions: params.keyphrase.trim()
      ? DEMO_ITEMS.filter((item) => item.title.toLowerCase().includes(params.keyphrase.trim().toLowerCase()))
          .slice(0, 5)
          .map((item) => ({ keyphrase: item.title }))
      : [],
  };
}
