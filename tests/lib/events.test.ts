import { describe, it, expect, vi, beforeEach } from 'vitest';

const widgetView = vi.fn();
const widgetItemClick = vi.fn();
const widgetFacetClick = vi.fn();
const widgetSuggestionClick = vi.fn();
const pageView = vi.fn();

vi.mock('@sitecore-cloudsdk/search/browser', () => ({
  widgetView,
  widgetItemClick,
  widgetFacetClick,
  widgetSuggestionClick,
  entityView: vi.fn(),
}));
vi.mock('@sitecore-cloudsdk/events/browser', () => ({ pageView }));

import {
  setTrackingReady,
  trackFacetClick,
  trackItemClick,
  trackPageView,
  trackSuggestionClick,
  trackWidgetView,
  type ResultsSnapshot,
} from '../../lib/sitecore-search/events';
import { SEARCH_DEFAULTS } from '../../lib/sitecore-search/types';

const snapshot: ResultsSnapshot = {
  widgetId: 'rfkid_7',
  pathname: '/search',
  state: {
    ...SEARCH_DEFAULTS,
    keyphrase: 'hello',
    page: 2,
    pageSize: 10,
    locale: { language: 'fr', country: 'FR' },
  },
  items: [
    { id: 'a', entity: 'product', title: 'A', url: '/a' },
    { id: 'b', entity: 'product', title: 'B' },
  ],
  total: 37,
};

describe('search events', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setTrackingReady(false);
  });

  it('sends nothing until the SDK is initialized (consent)', async () => {
    await trackWidgetView(snapshot);
    await trackPageView(snapshot.state);
    expect(widgetView).not.toHaveBeenCalled();
    expect(pageView).not.toHaveBeenCalled();
  });

  it('widgetView carries entity types, paging and locale', async () => {
    setTrackingReady(true);
    await trackWidgetView(snapshot);
    expect(widgetView).toHaveBeenCalledWith(
      expect.objectContaining({
        widgetId: 'rfkid_7',
        pathname: '/search',
        language: 'fr',
        country: 'FR',
        request: {
          keyword: 'hello',
          numResults: 2,
          totalResults: 37,
          numRequested: 10,
          pageSize: 10,
          pageNumber: 2,
        },
        entities: [
          { entity: 'product', id: 'a', uri: '/a' },
          { entity: 'product', id: 'b' },
        ],
      }),
    );
  });

  it('item click uses the absolute position across pages and the search pathname', async () => {
    setTrackingReady(true);
    await trackItemClick(snapshot, snapshot.items[1], 2);
    const arg = widgetItemClick.mock.calls[0][0];
    expect(arg.itemPosition).toBe(12);
    expect(arg.pathname).toBe('/search');
    expect(arg.entity).toEqual({ entity: 'product', id: 'b' });
  });

  it('facet click sends real positions and labels', async () => {
    setTrackingReady(true);
    await trackFacetClick(snapshot, {
      facetName: 'brand',
      facetLabel: 'Brand',
      facetPosition: 2,
      valueId: 'facetid_x',
      valueLabel: 'Acme',
      valuePosition: 3,
    });
    expect(widgetFacetClick.mock.calls[0][0].filters).toEqual([
      {
        name: 'brand',
        title: 'Brand',
        displayName: 'Acme',
        value: 'facetid_x',
        facetPosition: 2,
        valuePosition: 3,
      },
    ]);
    expect(widgetFacetClick.mock.calls[0][0].request.totalResults).toBe(37);
  });

  it('suggestion click reports block, text and position', async () => {
    setTrackingReady(true);
    await trackSuggestionClick(snapshot, { text: 'hello world', block: 'title', position: 1 });
    expect(widgetSuggestionClick.mock.calls[0][0].filters[0]).toMatchObject({
      name: 'title',
      value: 'hello world',
      valuePosition: 1,
    });
  });

  it('pageView uses the visitor locale, not a hard-coded "en"', async () => {
    setTrackingReady(true);
    await trackPageView(snapshot.state);
    expect(pageView.mock.calls[0][0].language).toBe('FR');
  });

  it('never throws into the UI when the SDK fails', async () => {
    setTrackingReady(true);
    widgetView.mockRejectedValueOnce(new Error('boom'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(trackWidgetView(snapshot)).resolves.toBeUndefined();
    warn.mockRestore();
  });
});
