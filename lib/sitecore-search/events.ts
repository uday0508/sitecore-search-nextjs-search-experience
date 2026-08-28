'use client';

/**
 * Thin wrapper around Sitecore Search / Cloud SDK event tracking.
 *
 * Components call these functions instead of importing the SDK's event
 * functions directly, for the same reason as `search.ts`: one place to
 * update if the SDK's event API changes, and components stay testable
 * without the SDK.
 *
 * The real SDK event functions take a single, fairly rich params object
 * (pathname, a structured `entity`/`request`, position indices, etc.) —
 * richer than the "just pass some IDs" shape you might guess from the docs
 * prose. The types imported below come straight from the SDK's own
 * `events/interfaces` module, so this file only compiles if it matches
 * what the SDK actually expects.
 *
 * All calls are fire-and-forget and swallow errors (logged via
 * `console.debug`) — a tracking failure should never break the UI.
 *
 * @see https://doc.sitecore.com/sdk/en/developers/latest/cloud-sdk/set-up-view-events.html
 * @see https://doc.sitecore.com/sdk/en/developers/latest/cloud-sdk/facets.html
 */
import { pageView } from '@sitecore-cloudsdk/events/browser';
import {
  entityView,
  widgetFacetClick,
  widgetItemClick,
  widgetSuggestionClick,
  type FacetFilterEventParams,
  type SearchEventEntity,
  type SearchEventRequest,
  type SuggestionFilterEventParams,
} from '@sitecore-cloudsdk/search/browser';
import { isSitecoreSearchConfigured } from './client';

function currentPathname(): string {
  return typeof window === 'undefined' ? '/' : window.location.pathname;
}

function safeTrack(label: string, fn: () => Promise<unknown>): void {
  if (!isSitecoreSearchConfigured()) return;
  fn().catch((error) => console.debug(`[sitecore-search] ${label} failed`, error));
}

/** A snapshot of the current search request, used to populate event payloads. */
export interface SearchRequestSnapshot {
  keyphrase?: string;
  pageNumber: number;
  pageSize: number;
  totalResults: number;
}

function toSearchEventRequest(snapshot: SearchRequestSnapshot): SearchEventRequest {
  return {
    keyword: snapshot.keyphrase,
    pageNumber: snapshot.pageNumber,
    pageSize: snapshot.pageSize,
    totalResults: snapshot.totalResults,
  };
}

/** Sends a VIEW event when the search page loads. */
export function trackSearchPageView(): void {
  safeTrack('pageView', () => pageView({ page: 'search' }));
}

export interface TrackResultClickParams {
  widgetId: string;
  entityId: string;
  entityType: string;
  /** 1-based position of this item within the full result set. */
  itemPosition: number;
  request: SearchRequestSnapshot;
}

/** Sends a click event when a visitor selects a search result. */
export function trackResultClick(params: TrackResultClickParams): void {
  const entity: SearchEventEntity = { id: params.entityId, entity: params.entityType };
  safeTrack('widgetItemClick', () =>
    widgetItemClick({
      pathname: currentPathname(),
      widgetId: params.widgetId,
      entity,
      itemPosition: params.itemPosition,
      request: toSearchEventRequest(params.request),
    }),
  );
}

export interface TrackFacetClickParams {
  widgetId: string;
  facetName: string;
  facetValueId: string;
  facetValueLabel: string;
  /** 0-based index of this facet within the response's facet list. */
  facetPosition: number;
  /** 0-based index of this value within the facet's value list. */
  valuePosition: number;
  request: SearchRequestSnapshot;
}

/** Sends a click event when a visitor applies (or removes) a facet filter. */
export function trackFacetClick(params: TrackFacetClickParams): void {
  const filter: FacetFilterEventParams = {
    name: params.facetName,
    title: params.facetName,
    value: params.facetValueId,
    valuePosition: params.valuePosition,
    displayName: params.facetValueLabel,
    facetPosition: params.facetPosition,
  };
  safeTrack('widgetFacetClick', () =>
    widgetFacetClick({
      pathname: currentPathname(),
      widgetId: params.widgetId,
      filters: [filter],
      request: toSearchEventRequest(params.request),
    }),
  );
}

export interface TrackSuggestionClickParams {
  widgetId: string;
  suggestionBlockName: string;
  keyphrase: string;
  /** 0-based index of this suggestion within the suggestions list. */
  valuePosition: number;
  request: SearchRequestSnapshot;
}

/** Sends a click event when a visitor selects a search suggestion. */
export function trackSuggestionClick(params: TrackSuggestionClickParams): void {
  const filter: SuggestionFilterEventParams = {
    name: params.suggestionBlockName,
    title: params.suggestionBlockName,
    value: params.keyphrase,
    valuePosition: params.valuePosition,
    displayName: params.keyphrase,
  };
  safeTrack('widgetSuggestionClick', () =>
    widgetSuggestionClick({
      pathname: currentPathname(),
      widgetId: params.widgetId,
      filters: [filter],
      request: toSearchEventRequest(params.request),
    }),
  );
}

export interface TrackEntityViewParams {
  entityId: string;
  entityType: string;
}

/** Sends an entity view event, e.g. when a result's detail content is shown. */
export function trackEntityView(params: TrackEntityViewParams): void {
  safeTrack('entityView', () =>
    entityView({
      pathname: currentPathname(),
      entity: { id: params.entityId, entity: params.entityType },
    }),
  );
}
