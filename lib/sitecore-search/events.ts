import {
  widgetFacetClick,
  widgetItemClick,
  widgetView
} from "@sitecore-cloudsdk/search/browser";

import type { SearchResult } from "./types";

interface EventRequest {
  keyword: string;
  numResults: number;
  totalResults: number;
  numRequested: number;
}

export function trackWidgetView(
  results: SearchResult[],
  widgetId: string,
  keyword: string,
  totalResults: number,
  pathname = "/search"
) {
  return widgetView({
    request: {
      keyword,
      numResults: results.length,
      totalResults,
      numRequested: results.length
    },
    entities: results.map((result) => ({
      entity: "content",
      id: result.id
    })),
    pathname,
    widgetId
  });
}

export function trackResultClick(
  result: SearchResult,
  widgetId: string,
  position: number,
  request: EventRequest,
  pathname = "/search"
) {
  return widgetItemClick({
    request,
    entity: {
      entity: "content",
      id: result.id
    },
    itemPosition: position,
    pathname,
    widgetId
  });
}

export function trackFacetClick(
  facet: {
    name: string;
    label?: string;
  },
  value: string,
  widgetId: string,
  request: EventRequest,
  valuePosition = 1,
  pathname = "/search"
) {
  return widgetFacetClick({
    filters: [
      {
        displayName: value,
        facetPosition: 1,
        name: facet.name,
        title: facet.label ?? facet.name,
        value,
        valuePosition
      }
    ],
    request,
    pathname,
    widgetId
  });
}
