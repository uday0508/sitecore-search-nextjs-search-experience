import { describe, it, expect } from 'vitest';
import { SearchWidgetItem } from '@sitecore-cloudsdk/search/server';
import { buildPreviewRequest, buildSearchRequest } from '../../lib/sitecore-search/request';
import { SEARCH_DEFAULTS, type SearchState } from '../../lib/sitecore-search/types';

const state = (o: Partial<SearchState> = {}): SearchState => ({ ...SEARCH_DEFAULTS, ...o });
const dto = (opts: ReturnType<typeof buildSearchRequest>['options']) =>
  new SearchWidgetItem('content', 'rfkid_7', opts).toDTO();

describe('buildSearchRequest', () => {
  it('omits query and suggestions for an empty keyphrase (browse mode)', () => {
    const { options } = buildSearchRequest(state(), { suggestionBlock: 's' });
    expect(options.query).toBeUndefined();
    expect(options.suggestion).toBeUndefined();
  });

  it('always requests sort choices so the dropdown can be populated', () => {
    const d = dto(buildSearchRequest(state()).options);
    expect(d.search?.sort).toEqual({ choices: true });
  });

  it('produces a valid SDK DTO with sort order and facet filters', () => {
    const { options } = buildSearchRequest(
      state({ keyphrase: ' shoes ', sort: 'price:desc', facets: { brand: ['f1', 'f2'], empty: [] } }),
    );
    const d = dto(options);
    expect(d.search?.query).toEqual({ keyphrase: 'shoes' });
    expect(d.search?.sort).toEqual({ choices: true, value: [{ name: 'price', order: 'desc' }] });
    expect(d.search?.facet).toMatchObject({
      all: true,
      types: [{ name: 'brand', filter: { type: 'or', values: ['f1', 'f2'] } }],
    });
  });

  it('only plans a geo filter when an attribute is configured', () => {
    const geo = { lat: 1, lon: 2, radiusKm: 10 };
    expect(buildSearchRequest(state({ geo })).geo).toBeUndefined();
    expect(buildSearchRequest(state({ geo }), { geoAttribute: 'loc' }).geo).toEqual({
      attribute: 'loc',
      ...geo,
    });
  });

  it('computes offset from page and pageSize', () => {
    const { options } = buildSearchRequest(state({ page: 4, pageSize: 25 }));
    expect(options.offset).toBe(75);
    expect(options.limit).toBe(25);
  });
});

describe('buildPreviewRequest', () => {
  it('builds a small suggestions-first request', () => {
    const d = new SearchWidgetItem(
      'content',
      'rfkid_6',
      buildPreviewRequest('sit', { suggestionBlock: 'title' }),
    ).toDTO();
    expect(d.search?.limit).toBe(4);
    expect(d.search?.suggestion).toEqual([{ name: 'title', max: 6 }]);
  });
});
