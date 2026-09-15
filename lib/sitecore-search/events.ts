import type { SearchState } from './types';
import type {
  WidgetItemClickEventParams,
  WidgetFacetClickEventParams,
  WidgetSuggestionClickEventParams,
  WidgetViewEventParams,
  WidgetNavigationClickEventParams,
  EntityViewEventParams,
} from '@sitecore-cloudsdk/search/browser';

let consentGranted = false;
export function setSearchConsent(granted: boolean) {
  consentGranted = granted;
}

async function loadEventsSdk() {
  return import('@sitecore-cloudsdk/events/browser');
}

async function loadSearchSdk() {
  return import('@sitecore-cloudsdk/search/browser');
}

function gated<T extends (...args: any[]) => any>(fn: T): T {
  return ((...args: Parameters<T>) => {
    if (!consentGranted) return;
    return fn(...args);
  }) as T;
}

// ---- Page view (from events package) ----

export const trackPageView = gated(async (state: SearchState) => {
  const { pageView } = await loadEventsSdk();
  // FIXED: pageView with searchData for Sitecore Search correlation [citation:4][citation:9]
  pageView({
    page: 'search',
    channel: 'WEB',
    language: 'en',
    searchData: {
      value: {
        keyword: state.keyphrase,
        page: state.page,
        size: state.pageSize,
      },
    },
  });
});

// ---- Widget view (fires when results render) ----

export type TrackWidgetViewParams = {
  widgetId: string;
  pathname: string;
  keyword: string;
  numResults: number;
  totalResults: number;
  numRequested: number;
  items: Array<{ id: string; entity?: string }>;
};

export const trackWidgetView = gated(
  async (params: TrackWidgetViewParams) => {
    const { widgetView } = await loadSearchSdk();

    const eventData: WidgetViewEventParams = {
      request: {
        keyword: params.keyword,
        numResults: params.numResults,
        totalResults: params.totalResults,
        numRequested: params.numRequested,
      },
      entities: params.items.map((item) => ({
        entity: item.entity ?? 'content',
        id: item.id,
      })),
      pathname: params.pathname,
      widgetId: params.widgetId,
    };

    widgetView(eventData);
  },
);

// ---- Item click ----

export type TrackItemClickParams = {
  pathname: string;
  itemPosition: number;
  entity: string;
  entityId: string;
  widgetId: string;
  keyword: string;
  numResults: number;
  totalResults: number;
  numRequested: number;
};

export const trackItemClick = gated(
  async (params: TrackItemClickParams) => {
    const { widgetItemClick } = await loadSearchSdk();

    const eventData: WidgetItemClickEventParams = {
      entity: { entity: params.entity, id: params.entityId },
      pathname: params.pathname,
      widgetId: params.widgetId,
      itemPosition: params.itemPosition,
      request: {
        keyword: params.keyword,
        numResults: params.numResults,
        totalResults: params.totalResults,
        numRequested: params.numRequested,
      },
    };

    widgetItemClick(eventData);
  },
);

// ---- Facet click ----

export type TrackFacetClickParams = {
  facetName: string;
  facetValue: string;
  widgetId: string;
  keyword: string;
  pathname: string;
};

export const trackFacetClick = gated(
  async (params: TrackFacetClickParams) => {
    const { widgetFacetClick } = await loadSearchSdk();

    const eventData: WidgetFacetClickEventParams = {
      filters: [
        {
          displayName: params.facetName,
          facetPosition: 0,
          name: params.facetName,
          title: params.facetName,
          value: params.facetValue,
          valuePosition: 0,
        },
      ],
      request: {
        keyword: params.keyword,
        numResults: 0,
        totalResults: 0,
        numRequested: 0,
      },
      pathname: params.pathname,
      widgetId: params.widgetId,
    };

    widgetFacetClick(eventData);
  },
);

// ---- Suggestion click ----

export type TrackSuggestionClickParams = {
  text: string;
  widgetId: string;
  keyword: string;
  pathname: string;
};

export const trackSuggestionClick = gated(
  async (params: TrackSuggestionClickParams) => {
    const { widgetSuggestionClick } = await loadSearchSdk();

    const eventData: WidgetSuggestionClickEventParams = {
      request: { keyword: params.keyword },
      pathname: params.pathname,
      widgetId: params.widgetId,
    };

    widgetSuggestionClick(eventData);
  },
);

// ---- Navigation click (pagination) ----

export type TrackNavigationClickParams = {
  widgetId: string;
  pathname: string;
  itemPosition: number;
};

export const trackNavigationClick = gated(
  async (params: TrackNavigationClickParams) => {
    const { widgetNavigationClick } = await loadSearchSdk();

    const eventData: WidgetNavigationClickEventParams = {
      widgetId: params.widgetId,
      pathname: params.pathname,
      itemPosition: params.itemPosition,
    };

    widgetNavigationClick(eventData);
  },
);

// ---- Entity view ----

export type TrackEntityViewParams = {
  entity: string;
  id: string;
  pathname: string;
};

export const trackEntityView = gated(
  async (params: TrackEntityViewParams) => {
    const { entityView } = await loadSearchSdk();

    const eventData: EntityViewEventParams = {
      entity: { entity: params.entity, id: params.id },
      pathname: params.pathname,
    };

    entityView(eventData);
  },
);