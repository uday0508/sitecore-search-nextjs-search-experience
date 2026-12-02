import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { searchExperience, previewSearch, __resetCloudSdkForTests } from '../../lib/sitecore-search/search';
import { mapSearchResponse } from '../../lib/sitecore-search/response';
import { SEARCH_DEFAULTS } from '../../lib/sitecore-search/types';
import type { SearchState } from '../../lib/sitecore-search/types';

function state(overrides: Partial<SearchState> = {}): SearchState {
  return { ...SEARCH_DEFAULTS, ...overrides };
}

const ENV_KEYS = [
  'SITECORE_SEARCH_EDGE_CONTEXT_ID',
  'SITECORE_SEARCH_SITE_NAME',
  'SITECORE_SEARCH_WIDGET_ID',
  'SITECORE_SEARCH_ENTITY',
  'SITECORE_SEARCH_SUGGESTION_BLOCK',
  'SITECORE_SEARCH_PREVIEW_WIDGET_ID',
  'SITECORE_SEARCH_GEO_ATTRIBUTE',
  'NEXT_PUBLIC_SITECORE_SEARCH_EDGE_CONTEXT_ID',
  'NEXT_PUBLIC_SITECORE_SEARCH_SITE_NAME',
  'NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID',
  'NEXT_PUBLIC_SITECORE_SEARCH_ENTITY',
] as const;

function clearEnv() {
  for (const k of ENV_KEYS) delete process.env[k];
}

describe('searchExperience (unconfigured → mock data)', () => {
  beforeEach(clearEnv);
  afterEach(clearEnv);

  it('returns mock results when SDK is not configured', async () => {
    const result = await searchExperience(state({ keyphrase: 'sitecore' }));
    expect(result.source).toBe('mock');
    expect(result.items.length).toBeGreaterThan(0);
  });

  it('returns empty results for a non-matching keyphrase', async () => {
    const result = await searchExperience(state({ keyphrase: 'zzzzzznotfound' }));
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('echoes page and pageSize back', async () => {
    const result = await searchExperience(state({ page: 2, pageSize: 5 }));
    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(5);
  });
});

describe('searchExperience (configured → real Cloud SDK, stubbed network)', () => {
  const sitecoreResponse = {
    dt: 10,
    ts: 1,
    widgets: [
      {
        rfk_id: 'rfkid_7',
        entity: 'content',
        total_item: 42,
        content: [{ id: 'a1', title: 'Hello', url: '/hello' }],
        facet: [
          { name: 'type', label: 'Type', value: [{ id: 'facetid_abc', text: 'Blog', count: 3 }] },
        ],
        sort: { choices: [{ name: 'title', label: 'Title' }] },
        suggestion: { title_context_aware: [{ text: 'hello world', freq: 2 }] },
      },
    ],
  };
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    clearEnv();
    __resetCloudSdkForTests();
    process.env.SITECORE_SEARCH_EDGE_CONTEXT_ID = 'ctx-123';
    process.env.SITECORE_SEARCH_SITE_NAME = 'my-site';
    process.env.SITECORE_SEARCH_WIDGET_ID = 'rfkid_7';
    process.env.SITECORE_SEARCH_ENTITY = 'content';
    process.env.SITECORE_SEARCH_SUGGESTION_BLOCK = 'title_context_aware';
    process.env.SITECORE_SEARCH_GEO_ATTRIBUTE = 'location';
    fetchMock = vi.fn(async () =>
      new Response(JSON.stringify(sitecoreResponse), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    clearEnv();
    vi.unstubAllGlobals();
  });

  it('initializes the SDK on the server and does not throw IE-0018', async () => {
    const result = await searchExperience(state({ keyphrase: 'hello' }));
    expect(result.source).toBe('sitecore');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends facets (by id), sort order, paging, locale, uuid and geo to Sitecore', async () => {
    await searchExperience(
      state({
        keyphrase: 'hello',
        page: 3,
        pageSize: 10,
        sort: 'title:desc',
        facets: { type: ['facetid_abc'] },
        locale: { language: 'fr', country: 'FR' },
        geo: { lat: 12.97, lon: 77.59, radiusKm: 25 },
      }),
      { browserId: 'browser-1', pageUri: 'https://example.com/search' },
    );

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(url)).toContain('ctx-123');
    const body = JSON.parse(String(init.body));
    const search = body.widget.items[0].search;

    expect(body.widget.items[0].rfk_id).toBe('rfkid_7');
    expect(body.widget.items[0].entity).toBe('content');
    expect(search.query.keyphrase).toBe('hello');
    expect(search.limit).toBe(10);
    expect(search.offset).toBe(20);
    expect(search.sort.value).toEqual([{ name: 'title', order: 'desc' }]);
    expect(search.facet.types).toEqual([
      { name: 'type', filter: { type: 'or', values: ['facetid_abc'] } },
    ]);
    expect(search.suggestion).toEqual([{ name: 'title_context_aware', max: 5 }]);
    expect(search.filter).toMatchObject({ name: 'location', type: 'geoDistance', distance: '25km' });

    // The SDK normalizes locale to lower case
    expect(body.context.locale).toEqual({ language: 'fr', country: 'fr' });
    expect(body.context.user.uuid).toBe('browser-1');
    expect(body.context.page.uri).toBe('https://example.com/search');
  });

  it('maps the widgets[] response into the UI model', async () => {
    const result = await searchExperience(state({ keyphrase: 'hello' }));
    expect(result.total).toBe(42);
    expect(result.items[0]).toMatchObject({ id: 'a1', title: 'Hello', url: '/hello', entity: 'content' });
    expect(result.facets[0].values[0]).toEqual({ value: 'facetid_abc', label: 'Blog', count: 3 });
    expect(result.sortChoices.map((c) => c.name)).toEqual(['title:asc', 'title:desc']);
    expect(result.suggestions).toEqual([{ text: 'hello world', freq: 2 }]);
  });

  it('previewSearch uses the same SDK and returns suggestions + items', async () => {
    const result = await previewSearch('hel', { language: 'en', country: 'US' });
    expect(result.items).toHaveLength(1);
    expect(result.suggestions[0].text).toBe('hello world');
    const body = JSON.parse(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body));
    expect(body.widget.items[0].search.limit).toBe(4);
  });

  it('propagates network failures so the route can return 502', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));
    // The SDK swallows fetch errors and resolves null — we must not show
    // that as "No results".
    await expect(searchExperience(state({ keyphrase: 'x' }))).rejects.toThrow(/no response/i);
  });

  it('treats a Sitecore error payload (no widgets) as an error, not "no results"', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ errors: [{ message: 'invalid rfk_id' }] }), { status: 400 }),
    );
    await expect(searchExperience(state({ keyphrase: 'x' }))).rejects.toThrow(/invalid rfk_id/);
  });

  it('treats a non-JSON / error response as unavailable', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Bad gateway', { status: 502 }));
    await expect(searchExperience(state({ keyphrase: 'x' }))).rejects.toThrow(/no response/i);
  });
});

describe('mapSearchResponse', () => {
  it('reads from widgets[0] and maps content items defensively', () => {
    const raw = {
      widgets: [
        {
          entity: 'product',
          total_item: 2,
          content: [
            { id: '1', title: 'A', description: 'desc-a', url: '/a' },
            { entity_id: '2', name: 'B', summary: 'desc-b', source_url: '/b' },
          ],
        },
      ],
    };
    const result = mapSearchResponse(raw, state());
    expect(result.total).toBe(2);
    expect(result.items[0]).toMatchObject({ id: '1', title: 'A', entity: 'product' });
    expect(result.items[1]).toMatchObject({ id: '2', title: 'B', url: '/b' });
  });

  it('picks the widget matching the requested widget id', () => {
    const raw = {
      widgets: [
        { rfk_id: 'other', content: [{ id: 'x' }] },
        { rfk_id: 'mine', content: [{ id: 'y' }] },
      ],
    };
    expect(mapSearchResponse(raw, state(), 'mine').items[0].id).toBe('y');
  });

  it('falls back to "Untitled" when title is missing', () => {
    const result = mapSearchResponse({ widgets: [{ content: [{ id: '1' }] }] }, state());
    expect(result.items[0].title).toBe('Untitled');
  });

  it('uses the facet value id as the filter value and text as the label', () => {
    const raw = {
      widgets: [
        {
          facet: [
            {
              name: 'type',
              label: 'Content type',
              value: [
                { id: 'facetid_doc', text: 'Documentation', count: 4 },
                { id: 'facetid_blog', text: 'Blog', count: 2 },
              ],
            },
          ],
        },
      ],
    };
    const result = mapSearchResponse(raw, state());
    expect(result.facets[0].label).toBe('Content type');
    expect(result.facets[0].values[0]).toEqual({ value: 'facetid_doc', label: 'Documentation', count: 4 });
  });

  it('expands each sort choice (response key: choices) into asc/desc tokens', () => {
    const raw = {
      widgets: [{ sort: { choices: [{ name: 'title', label: 'Title' }, { name: 'date', label: 'Date' }] } }],
    };
    const result = mapSearchResponse(raw, state());
    expect(result.sortChoices).toHaveLength(4);
    expect(result.sortChoices[1]).toEqual({ name: 'title:desc', label: 'Title ↓' });
  });

  it('flattens and de-duplicates suggestions from all blocks', () => {
    const raw = {
      widgets: [
        {
          suggestion: {
            a: [{ text: 'sitecore search', freq: 10 }, { text: 'sitecoreai', freq: 5 }],
            b: [{ text: 'Sitecore Search', freq: 1 }],
          },
        },
      ],
    };
    const result = mapSearchResponse(raw, state());
    expect(result.suggestions?.map((s) => s.text)).toEqual(['sitecore search', 'sitecoreai']);
  });

  it('handles empty / null responses', () => {
    for (const raw of [null, {}, { widgets: [] }]) {
      const result = mapSearchResponse(raw, state());
      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.facets).toEqual([]);
      expect(result.sortChoices).toEqual([]);
    }
  });
});
