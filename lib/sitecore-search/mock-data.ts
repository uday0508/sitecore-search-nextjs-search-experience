/**
 * Local mock backend used when Sitecore Search env vars are not set.
 * It mimics the real behaviour closely enough to demo every feature:
 * keyphrase, facets (by id), sort (name + order), pagination, locale,
 * suggestions and the geo "near me" filter.
 */
import { parseSort } from './sort';
import type {
  Facet,
  ResultItem,
  SearchExperienceResult,
  SearchState,
} from './types';

type MockDoc = {
  id: string;
  title: string;
  type: 'Documentation' | 'Blog' | 'Video';
  product: 'Search' | 'SitecoreAI' | 'Cloud SDK';
  date: string;
  /** A Sitecore office near which this item is "located" (for the geo POC). */
  lat: number;
  lon: number;
};

const OFFICES = [
  { lat: 55.6761, lon: 12.5683 }, // Copenhagen
  { lat: 37.7749, lon: -122.4194 }, // San Francisco
  { lat: 12.9716, lon: 77.5946 }, // Bengaluru
  { lat: 51.5072, lon: -0.1276 }, // London
  { lat: -33.8688, lon: 151.2093 }, // Sydney
];

const TOPICS: Array<[string, MockDoc['type'], MockDoc['product']]> = [
  ['Getting started with Sitecore Search', 'Documentation', 'Search'],
  ['Sitecore Search facets', 'Documentation', 'Search'],
  ['Sitecore Search events', 'Documentation', 'Search'],
  ['SitecoreAI and XM Cloud', 'Blog', 'SitecoreAI'],
  ['Next.js App Router patterns', 'Blog', 'Cloud SDK'],
  ['Cloud SDK reference', 'Documentation', 'Cloud SDK'],
  ['Sitecore Search pagination', 'Documentation', 'Search'],
  ['Sitecore Search sorting', 'Documentation', 'Search'],
  ['Sitecore Search suggestions', 'Video', 'Search'],
  ['Sitecore Search personalization', 'Video', 'Search'],
  ['Sitecore Search analytics', 'Blog', 'Search'],
  ['Sitecore Search widget configuration', 'Documentation', 'Search'],
  ['Sitecore Search entity schema', 'Documentation', 'Search'],
  ['Sitecore Search indexing', 'Video', 'Search'],
  ['Sitecore Search query syntax', 'Documentation', 'Search'],
  ['Sitecore Search ranking', 'Blog', 'Search'],
  ['Sitecore Search filters', 'Documentation', 'Search'],
  ['Sitecore Search geo search', 'Video', 'Search'],
  ['Sitecore Search range facets', 'Documentation', 'Search'],
  ['Sitecore Search multi-language', 'Blog', 'Search'],
  ['Sitecore Search consent', 'Documentation', 'Cloud SDK'],
  ['Sitecore Search CEC dashboard', 'Video', 'Search'],
  ['Sitecore Search A/B testing', 'Blog', 'Search'],
  ['Sitecore Search MLT recommendations', 'Documentation', 'Search'],
  ['Sitecore Search affinity', 'Blog', 'Search'],
  ['Sitecore Search RFM scoring', 'Documentation', 'Search'],
  ['Sitecore Search API keys', 'Documentation', 'Cloud SDK'],
  ['Sitecore Search Edge context', 'Documentation', 'Cloud SDK'],
  ['Sitecore Search Cloud Portal', 'Video', 'SitecoreAI'],
  ['Sitecore Search troubleshooting', 'Blog', 'Search'],
];

const ALL_DOCS: MockDoc[] = TOPICS.map(([title, type, product], i) => {
  const office = OFFICES[i % OFFICES.length];
  const month = String((i % 12) + 1).padStart(2, '0');
  return {
    id: String(i + 1),
    title,
    type,
    product,
    date: `2026-${month}-${String((i % 27) + 1).padStart(2, '0')}`,
    lat: office.lat,
    lon: office.lon,
  };
});

/** Same encoding idea as Sitecore: an opaque id per facet value. */
export function mockFacetId(name: string, value: string): string {
  return `facetid_${name}_${value.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

const FACET_FIELDS: Array<{ name: 'type' | 'product'; label: string }> = [
  { name: 'type', label: 'Content type' },
  { name: 'product', label: 'Product' },
];

function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function matchesFacets(
  doc: MockDoc,
  facets: SearchState['facets'],
  except?: string,
): boolean {
  return Object.entries(facets).every(([name, ids]) => {
    if (name === except || !ids.length) return true;
    const field = name as 'type' | 'product';
    if (!(field in doc)) return true;
    return ids.includes(mockFacetId(name, doc[field]));
  });
}

export function getMockResult(state: SearchState): SearchExperienceResult {
  const q = state.keyphrase.toLowerCase().trim();
  const localeTag = `${state.locale.language}-${state.locale.country}`.toLowerCase();

  let base = q
    ? ALL_DOCS.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.type.toLowerCase().includes(q) ||
          d.product.toLowerCase().includes(q),
      )
    : ALL_DOCS;

  if (state.geo) {
    const { lat, lon, radiusKm } = state.geo;
    base = base.filter((d) => haversineKm(lat, lon, d.lat, d.lon) <= radiusKm);
  }

  // Facet counts are "dynamic OR": each facet ignores its own selection.
  const facets: Facet[] = FACET_FIELDS.map(({ name, label }) => {
    const counts = new Map<string, number>();
    for (const d of base) {
      if (!matchesFacets(d, state.facets, name)) continue;
      counts.set(d[name], (counts.get(d[name]) ?? 0) + 1);
    }
    return {
      name,
      label,
      values: [...counts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([text, count]) => ({ value: mockFacetId(name, text), label: text, count })),
    };
  }).filter((f) => f.values.length > 0);

  let filtered = base.filter((d) => matchesFacets(d, state.facets));

  const sort = parseSort(state.sort);
  if (sort) {
    const dir = sort.order === 'desc' ? -1 : 1;
    const key = sort.name === 'date' ? 'date' : 'title';
    filtered = [...filtered].sort((a, b) => a[key].localeCompare(b[key]) * dir);
  }

  const items: ResultItem[] = filtered.map((d) => ({
    id: d.id,
    entity: 'content',
    title: localeTag === 'en-us' ? d.title : `[${localeTag}] ${d.title}`,
    description: `${d.type} · ${d.product} · ${d.date}`,
    url: `/docs/search/${d.id}`,
    attributes: { type: d.type, product: d.product, date: d.date },
  }));

  const start = (state.page - 1) * state.pageSize;

  return {
    items: items.slice(start, start + state.pageSize),
    total: items.length,
    page: state.page,
    pageSize: state.pageSize,
    facets,
    sortChoices: [
      { name: 'title:asc', label: 'Title ↑' },
      { name: 'title:desc', label: 'Title ↓' },
      { name: 'date:asc', label: 'Date ↑' },
      { name: 'date:desc', label: 'Date ↓' },
    ],
    suggestions: q
      ? ALL_DOCS.filter((d) => d.title.toLowerCase().includes(q))
          .slice(0, 5)
          .map((d) => ({ text: d.title.toLowerCase(), freq: 1 }))
      : [],
    source: 'mock',
  };
}

export type PreviewResult = {
  items: ResultItem[];
  suggestions: { text: string; freq?: number }[];
  total: number;
  source: 'sitecore' | 'mock';
};

export function getMockPreview(keyphrase: string, limit = 4): PreviewResult {
  const r = getMockResult({
    keyphrase,
    page: 1,
    pageSize: limit,
    facets: {},
    locale: { language: 'en', country: 'US' },
  });
  return { items: r.items, suggestions: r.suggestions ?? [], total: r.total, source: 'mock' };
}
