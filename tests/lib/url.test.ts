import { describe, it, expect } from 'vitest';
import { parseSearchParams, serializeSearchState, MAX_PAGE_SIZE } from '../../lib/sitecore-search/url';
import { SEARCH_DEFAULTS } from '../../lib/sitecore-search/types';

describe('url state', () => {
  it('round-trips a full state including geo', () => {
    const s = {
      ...SEARCH_DEFAULTS,
      keyphrase: 'a b',
      page: 2,
      pageSize: 24,
      sort: 'title:desc',
      facets: { type: ['facetid_1', 'facetid_2'] },
      locale: { language: 'fr', country: 'FR' },
      geo: { lat: 12.9716, lon: 77.5946, radiusKm: 50 },
    };
    expect(parseSearchParams(new URLSearchParams(serializeSearchState(s)))).toEqual(s);
  });

  it('clamps page size and rejects junk', () => {
    const s = parseSearchParams(new URLSearchParams(`size=100000&page=-3`));
    expect(s.pageSize).toBe(MAX_PAGE_SIZE);
    expect(s.page).toBe(1);
  });

  it('ignores invalid coordinates', () => {
    expect(parseSearchParams(new URLSearchParams('near=999,1')).geo).toBeUndefined();
    expect(parseSearchParams(new URLSearchParams('near=abc')).geo).toBeUndefined();
  });

  it('de-duplicates repeated facet values', () => {
    const s = parseSearchParams(new URLSearchParams('f.type=a&f.type=a&f.type=b'));
    expect(s.facets.type).toEqual(['a', 'b']);
  });

  it('accepts a Next.js searchParams record', () => {
    const s = parseSearchParams({ q: 'x', 'f.type': ['a', 'b'] });
    expect(s.keyphrase).toBe('x');
    expect(s.facets.type).toEqual(['a', 'b']);
  });
});
