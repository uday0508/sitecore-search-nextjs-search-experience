// Locale
export type Locale = {
  language: string;
  country: string;
};

// Optional geo filter (POC) — "near me" search
export type GeoState = {
  lat: number;
  lon: number;
  radiusKm: number;
};

// Search state — URL-serializable
export type SearchState = {
  keyphrase: string;
  page: number;
  pageSize: number;
  /** Sort token: `<sortOptionName>:<asc|desc>` (see sort.ts) */
  sort?: string;
  /** facet name → selected facet value ids (`facetid_…` in Sitecore Search) */
  facets: Record<string, string[]>;
  locale: Locale;
  geo?: GeoState;
};

// Suggestions dropdown items
export type Suggestion = {
  text: string;
  freq?: number;
};

// Sort dropdown choices
export type SortChoice = {
  /** Sort token, e.g. `title:asc` */
  name: string;
  label: string;
};

// Facets
export type FacetValue = {
  /** The value sent back to Sitecore when filtering (facet value id). */
  value: string;
  label: string;
  count?: number;
};

export type Facet = {
  name: string;
  label: string;
  values: FacetValue[];
};

// Result items
export type ResultItem = {
  id: string;
  entity: string;
  title: string;
  description?: string;
  url?: string;
  imageUrl?: string;
  attributes?: Record<string, unknown>;
};

// Top-level search response
export type SearchExperienceResult = {
  items: ResultItem[];
  total: number;
  page: number;
  pageSize: number;
  facets: Facet[];
  sortChoices: SortChoice[];
  suggestions?: Suggestion[];
  /** Where the data came from — handy for the UI banner and debugging. */
  source: 'sitecore' | 'mock';
};

// Public (browser-safe) settings passed from the server to client components
export type PublicSearchSettings = {
  enabled: boolean;
  widgetId: string;
  previewWidgetId: string;
  entity: string;
  suggestionBlock: string;
  geoEnabled: boolean;
};

// Default state — used by url.ts and tests
export const SEARCH_DEFAULTS: SearchState = {
  keyphrase: '',
  page: 1,
  pageSize: 12,
  sort: undefined,
  facets: {},
  locale: { language: 'en', country: 'US' },
  geo: undefined,
};

// Backward-compat alias for older test files
export const defaultQueryParams = SEARCH_DEFAULTS;
