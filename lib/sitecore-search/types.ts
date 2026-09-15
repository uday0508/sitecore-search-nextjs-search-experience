// Locale
export type Locale = {
  language: string;
  country: string;
};

// Search state — URL-serializable
export type SearchState = {
  keyphrase: string;
  page: number;
  pageSize: number;
  sort?: string;
  facets: Record<string, string[]>;
  locale: Locale;
};

// Suggestions dropdown items
export type Suggestion = {
  text: string;
  freq?: number;
};

// Sort dropdown choices
export type SortChoice = {
  name: string;
  label: string;
};

// Facets
export type FacetValue = {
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
};

// Default state — used by url.ts and tests
export const SEARCH_DEFAULTS: SearchState = {
  keyphrase: '',
  page: 1,
  pageSize: 12,
  sort: undefined,
  facets: {},
  locale: { language: 'en', country: 'US' },
};

// Backward-compat alias for older test files
export const defaultQueryParams = SEARCH_DEFAULTS;