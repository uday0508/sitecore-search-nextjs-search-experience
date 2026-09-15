import { describe, it, expect } from 'vitest';
import { getMockResult } from '../../lib/sitecore-search/mock-data';
import { SEARCH_DEFAULTS } from '../../lib/sitecore-search/types';
import type { SearchState } from '../../lib/sitecore-search/types';

function state(overrides: Partial<SearchState> = {}): SearchState {
  return { ...SEARCH_DEFAULTS, ...overrides };
}

describe('getMockResult', () => {
  it('returns all items when keyphrase is empty', () => {
    const result = getMockResult(state());
    expect(result.total).toBeGreaterThan(0);
    expect(result.items.length).toBeGreaterThan(0);
  });

  it('filters by keyphrase in title or description', () => {
    const result = getMockResult(state({ keyphrase: 'facets' }));
    expect(result.items.every((i) =>
      `${i.title} ${i.description ?? ''}`.toLowerCase().includes('facets'),
    )).toBe(true);
  });

  it('returns empty when keyphrase matches nothing', () => {
    const result = getMockResult(state({ keyphrase: 'zzzzzznotfound' }));
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('paginates with offset and limit', () => {
    const page1 = getMockResult(state({ page: 1, pageSize: 2 }));
    const page2 = getMockResult(state({ page: 2, pageSize: 2 }));
    expect(page1.items.length).toBe(2);
    expect(page2.items.length).toBe(2);
    expect(page1.items[0].id).not.toBe(page2.items[0].id);
  });

  it('returns stable total across pages', () => {
    const a = getMockResult(state({ page: 1 }));
    const b = getMockResult(state({ page: 3 }));
    expect(a.total).toBe(b.total);
  });

  it('prefixes titles when locale is not en-US', () => {
    const result = getMockResult(
      state({ locale: { language: 'fr', country: 'fr' } }),
    );
    expect(result.items.every((i) => i.title.startsWith('[fr-fr]'))).toBe(true);
  });

  it('returns suggestions when keyphrase matches', () => {
    const result = getMockResult(state({ keyphrase: 'sitecore' }));
    expect(result.suggestions?.length).toBeGreaterThan(0);
  });

  it('always returns sortChoices', () => {
    const result = getMockResult(state());
    expect(result.sortChoices.length).toBeGreaterThan(0);
    expect(result.sortChoices[0]).toHaveProperty('name');
    expect(result.sortChoices[0]).toHaveProperty('label');
  });
});