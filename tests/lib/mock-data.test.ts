import { describe, expect, it } from 'vitest';
import { fetchMockSearchResults } from '../../lib/sitecore-search/mock-data';
import { defaultQueryParams } from '../../lib/sitecore-search/types';

describe('fetchMockSearchResults', () => {
  it('returns a page of items matching the configured page size', async () => {
    const params = defaultQueryParams(5);
    const result = await fetchMockSearchResults(params);

    expect(result.items).toHaveLength(5);
    expect(result.totalItems).toBeGreaterThan(5);
    expect(result.facets.length).toBeGreaterThan(0);
    expect(result.sortChoices.length).toBeGreaterThan(0);
  });

  it('filters items by keyphrase', async () => {
    const params = { ...defaultQueryParams(50), keyphrase: 'Blog article #1' };
    const result = await fetchMockSearchResults(params);

    expect(result.items.length).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.title.toLowerCase()).toContain('blog article #1');
    }
  });

  it('returns no items for a keyphrase that matches nothing', async () => {
    const params = { ...defaultQueryParams(50), keyphrase: 'zzz-no-such-result-zzz' };
    const result = await fetchMockSearchResults(params);

    expect(result.items).toHaveLength(0);
    expect(result.totalItems).toBe(0);
  });

  it('filters by selected facet values', async () => {
    const params = { ...defaultQueryParams(50), selectedFacets: { category: ['guides'] } };
    const result = await fetchMockSearchResults(params);

    expect(result.items.length).toBeGreaterThan(0);
    for (const item of result.items) {
      expect(item.attributes.category).toBe('Guides');
    }
  });

  it('sorts by title ascending and descending', async () => {
    const asc = await fetchMockSearchResults({ ...defaultQueryParams(50), sortName: 'title', sortOrder: 'asc' });
    const titlesAsc = asc.items.map((i) => i.title);
    expect(titlesAsc).toEqual([...titlesAsc].sort());

    const desc = await fetchMockSearchResults({ ...defaultQueryParams(50), sortName: 'title', sortOrder: 'desc' });
    const titlesDesc = desc.items.map((i) => i.title);
    expect(titlesDesc).toEqual([...titlesDesc].sort().reverse());
  });

  it('paginates correctly using page and itemsPerPage', async () => {
    const page1 = await fetchMockSearchResults({ ...defaultQueryParams(10), page: 1 });
    const page2 = await fetchMockSearchResults({ ...defaultQueryParams(10), page: 2 });

    expect(page1.items[0]?.id).not.toBe(page2.items[0]?.id);
  });

  it('returns keyphrase suggestions when a keyphrase is present, and none when empty', async () => {
    const withKeyphrase = await fetchMockSearchResults({ ...defaultQueryParams(50), keyphrase: 'Guides' });
    expect(withKeyphrase.suggestions.length).toBeGreaterThan(0);

    const withoutKeyphrase = await fetchMockSearchResults(defaultQueryParams(50));
    expect(withoutKeyphrase.suggestions).toHaveLength(0);
  });
});
