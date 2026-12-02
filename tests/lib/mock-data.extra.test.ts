import { describe, it, expect } from 'vitest';
import { getMockResult, mockFacetId } from '../../lib/sitecore-search/mock-data';
import { SEARCH_DEFAULTS, type SearchState } from '../../lib/sitecore-search/types';

const state = (o: Partial<SearchState> = {}): SearchState => ({ ...SEARCH_DEFAULTS, pageSize: 100, ...o });

describe('mock backend parity with Sitecore', () => {
  it('filters by facet value id', () => {
    const r = getMockResult(state({ facets: { type: [mockFacetId('type', 'Video')] } }));
    expect(r.total).toBeGreaterThan(0);
    expect(r.items.every((i) => i.attributes?.type === 'Video')).toBe(true);
  });

  it('keeps counts for other values of the selected facet (dynamic OR)', () => {
    const r = getMockResult(state({ facets: { type: [mockFacetId('type', 'Video')] } }));
    expect(r.facets.find((f) => f.name === 'type')!.values.length).toBeGreaterThan(1);
  });

  it('sorts by name + order', () => {
    const asc = getMockResult(state({ sort: 'title:asc' })).items.map((i) => i.title);
    const desc = getMockResult(state({ sort: 'title:desc' })).items.map((i) => i.title);
    expect(desc).toEqual([...asc].reverse());
  });

  it('applies the geo radius', () => {
    const near = getMockResult(state({ geo: { lat: 12.97, lon: 77.59, radiusKm: 50 } }));
    expect(near.total).toBeGreaterThan(0);
    expect(near.total).toBeLessThan(getMockResult(state()).total);
  });
});
