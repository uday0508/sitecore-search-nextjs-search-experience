export type SearchEntity = "content" | "product" | "category" | "store" | "video";

export interface SearchResult {
  id: string;
  title: string;
  description?: string;
  url?: string;
  imageUrl?: string;
  type?: string;
  sourceId?: string;
  [key: string]: unknown;
}

export interface FacetValue {
  id?: string;
  text: string;
  count: number;
}

export interface SearchFacet {
  name: string;
  label?: string;
  value: FacetValue[];
}

export interface SearchResponseModel {
  results: SearchResult[];
  facets: SearchFacet[];
  total: number;
  offset: number;
  limit: number;
}

export interface SearchRequestOptions {
  keyword: string;
  offset: number;
  limit: number;
  facetFilters: Record<string, string[]>;
}
