/**
 * Browser-side Sitecore Search event tracking (Cloud SDK `search/browser`).
 *
 * Every tracker waits until the browser SDK has been initialized by
 * <CloudSDKProvider>, which only happens after the visitor grants consent.
 * Before that (or in mock mode) calls are silently dropped — they never throw
 * into the UI.
 */
import type {
  FacetFilterEventParams,
  SearchEventEntity,
  SearchEventRequest,
  WidgetFacetClickEventParams,
  WidgetItemClickEventParams,
  WidgetSuggestionClickEventParams,
  WidgetViewEventParams,
  EntityViewEventParams,
} from '@sitecore-cloudsdk/search/browser';
import type { Locale, ResultItem, SearchState } from './types';

let ready = false;
const listeners = new Set<(ready: boolean) => void>();

/** Called by CloudSDKProvider once `CloudSDK(...).initialize()` resolved. */
export function setTrackingReady(value: boolean) {
  ready = value;
  listeners.forEach((l) => l(value));
}
export function isTrackingReady() {
  return ready;
}
export function onTrackingReadyChange(fn: (ready: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Back-compat for v0.1 callers. Consent is now handled by the provider. */
export function setSearchConsent(granted: boolean) {
  if (!granted) setTrackingReady(false);
}

const loadSearchSdk = () => import('@sitecore-cloudsdk/search/browser');
const loadEventsSdk = () => import('@sitecore-cloudsdk/events/browser');

async function safely(fn: () => Promise<unknown> | unknown) {
  if (!ready) return;
  try {
    await fn();
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[sitecore-search] event failed', err);
    }
  }
}

// ---- Shared builders ------------------------------------------------------

export type ResultsSnapshot = {
  widgetId: string;
  pathname: string;
  state: SearchState;
  items: ResultItem[];
  total: number;
};

function base(locale: Locale, pathname: string) {
  return {
    pathname,
    language: locale.language,
    country: locale.country,
    channel: 'WEB',
    page: 'search',
  };
}

export function buildEventRequest(s: ResultsSnapshot): SearchEventRequest {
  return {
    keyword: s.state.keyphrase,
    numResults: s.items.length,
    totalResults: s.total,
    numRequested: s.state.pageSize,
    pageSize: s.state.pageSize,
    pageNumber: s.state.page,
  };
}

function toEntity(item: ResultItem): SearchEventEntity {
  return { entity: item.entity, id: item.id, ...(item.url ? { uri: item.url } : {}) };
}

// ---- Page view (events package) ------------------------------------------

export async function trackPageView(state: SearchState) {
  await safely(async () => {
    const { pageView } = await loadEventsSdk();
    await pageView({
      page: 'search',
      channel: 'WEB',
      language: state.locale.language.toUpperCase(),
      searchData: {
        keyword: state.keyphrase,
        page: state.page,
        size: state.pageSize,
      },
    });
  });
}

// ---- Widget view: fires each time a result set is rendered ----------------

export async function trackWidgetView(s: ResultsSnapshot) {
  await safely(async () => {
    const { widgetView } = await loadSearchSdk();
    const params: WidgetViewEventParams = {
      ...base(s.state.locale, s.pathname),
      widgetId: s.widgetId,
      request: buildEventRequest(s),
      entities: s.items.map(toEntity),
    };
    await widgetView(params);
  });
}

// ---- Item click -----------------------------------------------------------

export async function trackItemClick(s: ResultsSnapshot, item: ResultItem, position: number) {
  await safely(async () => {
    const { widgetItemClick } = await loadSearchSdk();
    const params: WidgetItemClickEventParams = {
      ...base(s.state.locale, s.pathname),
      widgetId: s.widgetId,
      request: buildEventRequest(s),
      entity: toEntity(item),
      // 1-based position across pages, as Sitecore expects for ranking signals
      itemPosition: (s.state.page - 1) * s.state.pageSize + position,
    };
    await widgetItemClick(params);
  });
}

// ---- Facet click ----------------------------------------------------------

export type FacetClick = {
  facetName: string;
  facetLabel: string;
  facetPosition: number;
  valueId: string;
  valueLabel: string;
  valuePosition: number;
};

export function buildFacetFilter(c: FacetClick): FacetFilterEventParams {
  return {
    name: c.facetName,
    title: c.facetLabel,
    displayName: c.valueLabel,
    value: c.valueId,
    facetPosition: c.facetPosition,
    valuePosition: c.valuePosition,
  };
}

export async function trackFacetClick(s: ResultsSnapshot, click: FacetClick) {
  await safely(async () => {
    const { widgetFacetClick } = await loadSearchSdk();
    const params: WidgetFacetClickEventParams = {
      ...base(s.state.locale, s.pathname),
      widgetId: s.widgetId,
      request: buildEventRequest(s),
      filters: [buildFacetFilter(click)],
    };
    await widgetFacetClick(params);
  });
}

// ---- Suggestion click -----------------------------------------------------

export async function trackSuggestionClick(
  s: ResultsSnapshot,
  suggestion: { text: string; block: string; position: number },
) {
  await safely(async () => {
    const { widgetSuggestionClick } = await loadSearchSdk();
    const params: WidgetSuggestionClickEventParams = {
      ...base(s.state.locale, s.pathname),
      widgetId: s.widgetId,
      request: { keyword: s.state.keyphrase },
      filters: [
        {
          name: suggestion.block,
          title: 'suggestion',
          displayName: suggestion.text,
          value: suggestion.text,
          valuePosition: suggestion.position,
        },
      ],
    };
    await widgetSuggestionClick(params);
  });
}

// ---- Entity view (call on the detail page of a clicked result) -------------

export async function trackEntityView(
  entity: { entity: string; id: string; uri?: string },
  locale: Locale,
  pathname: string,
) {
  await safely(async () => {
    const { entityView } = await loadSearchSdk();
    const params: EntityViewEventParams = { ...base(locale, pathname), entity };
    await entityView(params);
  });
}
