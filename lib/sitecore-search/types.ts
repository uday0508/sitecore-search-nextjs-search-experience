/**
 * App-level TypeScript models for the search experience.
 *
 * These are intentionally decoupled from the raw Sitecore Cloud SDK / Discover
 * API response shapes. `lib/sitecore-search/search.ts` is the only place that
 * translates between the two — every component and test in this repo works
 * against these stable, app-owned types instead.
 */

/** The Sitecore Search entity being queried (e.g. "content", "product"). */
export type WidgetEntity = string;

export interface SearchFacetValue {
  /** Facet value ID, used when building filter requests. */
  id: string;
  /** Human-readable label shown in the UI. */
  label: string;
  /** Number of matching results for this facet value, if returned. */
  count?: number;
}

export interface SearchFacet {
  /** Facet name, as configured in Sitecore Search. */
  name: string;
  /** Human-readable facet label. */
  label: string;
  values: SearchFacetValue[];
}

export interface SortChoice {
  /** Sort option name, as configured in Sitecore Search. */
  name: string;
  /** Human-readable label for the sort option. */
  label: string;
  /**
   * Sort direction. Not part of the Sitecore Search sort-choices response
   * (which only returns `name`/`label`) — this app expands each response
   * choice into an "asc" and a "desc" option so the UI has both to offer.
   */
  order: 'asc' | 'desc';
}

export interface SearchResultItem {
  id: string;
  title: string;
  description?: string;
  url?: string;
  imageUrl?: string;
  /** Any additional attributes returned for this entity. */
  attributes: Record<string, unknown>;
}

export interface SearchSuggestion {
  keyphrase: string;
}

/** Selected facet values, keyed by facet name. */
export type SelectedFacets = Record<string, string[]>;

export interface SearchQueryParams {
  keyphrase: string;
  page: number;
  itemsPerPage: number;
  sortName?: string;
  sortOrder?: 'asc' | 'desc';
  selectedFacets: SelectedFacets;
}

export interface SearchExperienceResult {
  items: SearchResultItem[];
  totalItems: number;
  facets: SearchFacet[];
  sortChoices: SortChoice[];
  /** Populated only when `params.keyphrase` is non-empty. */
  suggestions: SearchSuggestion[];
  /** Set when Sitecore Search silently substituted the keyphrase (fallback). */
  correctedKeyphrase?: string;
}

export function defaultQueryParams(itemsPerPage: number): SearchQueryParams {
  return {
    keyphrase: '',
    page: 1,
    itemsPerPage,
    selectedFacets: {},
  };
}

export function emptyResult(): SearchExperienceResult {
  return {
    items: [],
    totalItems: 0,
    facets: [],
    sortChoices: [],
    suggestions: [],
  };
}
