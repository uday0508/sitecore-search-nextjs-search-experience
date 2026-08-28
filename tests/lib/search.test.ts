import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultQueryParams } from '../../lib/sitecore-search/types';

const ENV_KEYS = [
  'NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID',
  'NEXT_PUBLIC_SITECORE_SITE_NAME',
  'NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID',
  'NEXT_PUBLIC_SITECORE_SEARCH_SUGGESTION_BLOCK',
] as const;

const originalEnv: Record<string, string | undefined> = {};

// Mock the Cloud SDK before importing the module under test, so `search.ts`
// never touches the real network or requires real credentials in CI.
const searchWidgetItemSpy = vi.fn();
const getWidgetDataMock = vi.fn();

vi.mock('@sitecore-cloudsdk/search/browser', () => {
  class SearchWidgetItem {
    entity: string;
    widgetId: string;
    options: Record<string, unknown>;
    constructor(entity: string, widgetId: string, options: Record<string, unknown>) {
      this.entity = entity;
      this.widgetId = widgetId;
      this.options = options;
      searchWidgetItemSpy(entity, widgetId, options);
    }
  }
  class Context {
    locale?: { language?: string; country?: string };
    constructor(opts: { locale?: { language?: string; country?: string } }) {
      this.locale = opts.locale;
    }
  }
  class WidgetRequestData {
    items: unknown[];
    constructor(items: unknown[]) {
      this.items = items;
    }
  }
  return {
    SearchWidgetItem,
    Context,
    WidgetRequestData,
    getWidgetData: getWidgetDataMock,
  };
});

beforeEach(() => {
  for (const key of ENV_KEYS) originalEnv[key] = process.env[key];
  process.env.NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID = 'ctx-123';
  process.env.NEXT_PUBLIC_SITECORE_SITE_NAME = 'my-site';
  process.env.NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID = 'rfkid_7';
  process.env.NEXT_PUBLIC_SITECORE_SEARCH_SUGGESTION_BLOCK = 'title_context_aware';
  searchWidgetItemSpy.mockClear();
  getWidgetDataMock.mockReset();
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});

describe('fetchSearchResults (Cloud SDK path)', () => {
  it('builds a widget request with query, facet, and pagination options', async () => {
    getWidgetDataMock.mockResolvedValue({
      dt: 0,
      ts: 0,
      widgets: [{ rfk_id: 'rfkid_7', type: 'content_grid', used_in: 'page', entity: 'content', content: [], total_item: 0, suggestion: {} }],
    });

    const { fetchSearchResults } = await import('../../lib/sitecore-search/search');

    await fetchSearchResults({
      keyphrase: 'shoes',
      page: 2,
      itemsPerPage: 10,
      selectedFacets: { category: ['guides'] },
    });

    expect(searchWidgetItemSpy).toHaveBeenCalledTimes(1);
    const call = searchWidgetItemSpy.mock.calls[0];
    if (!call) throw new Error('expected SearchWidgetItem to have been constructed');
    const [entity, widgetId, options] = call;
    expect(entity).toBe('content');
    expect(widgetId).toBe('rfkid_7');
    expect(options.limit).toBe(10);
    expect(options.offset).toBe(10); // (page 2 - 1) * itemsPerPage
    expect(options.query).toEqual({ keyphrase: 'shoes' });
    expect(options.facet).toEqual({
      all: true,
      types: [{ name: 'category', filter: { type: 'or', values: ['guides'] } }],
    });
    // A keyphrase is present, so a suggestion request is attached using the configured block name.
    expect(options.suggestion).toEqual([{ name: 'title_context_aware', max: 5 }]);
  });

  it('maps a raw widget response into the app-level SearchExperienceResult shape', async () => {
    getWidgetDataMock.mockResolvedValue({
      dt: 0,
      ts: 0,
      widgets: [
        {
          rfk_id: 'rfkid_7',
          type: 'content_grid',
          used_in: 'page',
          entity: 'content',
          content: [{ id: '1', title: 'Result one', description: 'desc', url: '/one', image_url: '/img.jpg' }],
          total_item: 1,
          facet: [
            {
              name: 'category',
              label: 'Category',
              value: [{ id: 'guides', text: 'Guides', count: 3 }],
            },
          ],
          sort: { choices: [{ name: 'title', label: 'Title' }] },
          suggestion: { title_context_aware: [{ text: 'shoe', freq: 10 }, { text: 'shoes', freq: 5 }] },
        },
      ],
    });

    const { fetchSearchResults } = await import('../../lib/sitecore-search/search');
    const result = await fetchSearchResults({ ...defaultQueryParams(10), keyphrase: 'sho' });

    expect(result.items).toEqual([
      { id: '1', title: 'Result one', description: 'desc', url: '/one', imageUrl: '/img.jpg', attributes: {} },
    ]);
    expect(result.totalItems).toBe(1);
    // The SDK response labels facet values `text`, mapped to our `label` field.
    expect(result.facets).toEqual([
      { name: 'category', label: 'Category', values: [{ id: 'guides', label: 'Guides', count: 3 }] },
    ]);
    // Sort direction isn't in the SDK response, so each choice is expanded into asc + desc options.
    expect(result.sortChoices).toEqual([
      { name: 'title', label: 'Title (A\u2013Z)', order: 'asc' },
      { name: 'title', label: 'Title (Z\u2013A)', order: 'desc' },
    ]);
    // Suggestions are keyed by suggestion-block name in the SDK response.
    expect(result.suggestions).toEqual([{ keyphrase: 'shoe' }, { keyphrase: 'shoes' }]);
  });

  it('omits the query and suggestion objects entirely when the keyphrase is empty', async () => {
    getWidgetDataMock.mockResolvedValue({
      dt: 0,
      ts: 0,
      widgets: [{ rfk_id: 'rfkid_7', type: 'content_grid', used_in: 'page', entity: 'content', content: [], total_item: 0, suggestion: {} }],
    });

    const { fetchSearchResults } = await import('../../lib/sitecore-search/search');
    await fetchSearchResults(defaultQueryParams(10));

    const call = searchWidgetItemSpy.mock.calls[0];
    if (!call) throw new Error('expected SearchWidgetItem to have been constructed');
    const [, , options] = call;
    expect(options.query).toBeUndefined();
    expect(options.suggestion).toBeUndefined();
  });

  it('falls back to an empty result set when getWidgetData resolves null', async () => {
    getWidgetDataMock.mockResolvedValue(null);

    const { fetchSearchResults } = await import('../../lib/sitecore-search/search');
    const result = await fetchSearchResults(defaultQueryParams(10));

    expect(result.items).toEqual([]);
    expect(result.totalItems).toBe(0);
    expect(result.facets).toEqual([]);
    expect(result.sortChoices).toEqual([]);
    expect(result.suggestions).toEqual([]);
  });
});
