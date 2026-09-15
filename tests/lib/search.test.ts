import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  searchExperience,
  mapSearchResponse,
} from '../../lib/sitecore-search/search';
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
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.total).toBeGreaterThan(0);
  });

  it('returns empty results for a non-matching keyphrase', async () => {
    const result = await searchExperience(
      state({ keyphrase: 'zzzzzznotfound' }),
    );
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('echoes page and pageSize back', async () => {
    const result = await searchExperience(state({ page: 2, pageSize: 5 }));
    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(5);
  });
});

describe('mapSearchResponse', () => {
  it('maps content items with defensive field reading', () => {
    const raw = {
      total_item: 2,
      content: [
        { id: '1', title: 'A', description: 'desc-a', url: '/a' },
        { entity_id: '2', name: 'B', summary: 'desc-b', source_url: '/b' },
      ],
    };
    const result = mapSearchResponse(raw, state());
    expect(result.total).toBe(2);
    expect(result.items[0].id).toBe('1');
    expect(result.items[0].title).toBe('A');
    expect(result.items[1].id).toBe('2');
    expect(result.items[1].title).toBe('B');
  });

  it('falls back to "Untitled" when title is missing', () => {
    const raw = { content: [{ id: '1' }] };
    const result = mapSearchResponse(raw, state());
    expect(result.items[0].title).toBe('Untitled');
  });

  it('maps facets using "text" as label', () => {
    const raw = {
      facet: [
        {
          name: 'type',
          label: 'Content type',
          value: [
            { value: 'doc', text: 'Documentation', count: 4 },
            { value: 'blog', text: 'Blog', count: 2 },
          ],
        },
      ],
    };
    const result = mapSearchResponse(raw, state());
    expect(result.facets[0].label).toBe('Content type');
    expect(result.facets[0].values[0].label).toBe('Documentation');
  });

  it('expands each sort choice into A–Z / Z–A pairs', () => {
    const raw = {
      sort: {
        choice: [
          { name: 'title', label: 'Title' },
          { name: 'date', label: 'Date' },
        ],
      },
    };
    const result = mapSearchResponse(raw, state());
    expect(result.sortChoices).toHaveLength(4);
    expect(result.sortChoices[0].label).toContain('A–Z');
    expect(result.sortChoices[1].label).toContain('Z–A');
    expect(result.sortChoices[1].name).toBe('title__desc');
  });

  it('flattens suggestions from the block-keyed object', () => {
    const raw = {
      suggestion: {
        default: [
          { text: 'sitecore search', freq: 10 },
          { text: 'sitecoreai', freq: 5 },
        ],
      },
    };
    const result = mapSearchResponse(raw, state());
    expect(result.suggestions).toHaveLength(2);
    expect(result.suggestions?.[0].text).toBe('sitecore search');
  });

  it('handles a completely empty response', () => {
    const result = mapSearchResponse({}, state());
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.facets).toEqual([]);
    expect(result.sortChoices).toEqual([]);
  });
});