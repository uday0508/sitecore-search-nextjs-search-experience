/**
 * Pure request builder: SearchState → Cloud SDK `SearchOptions`.
 *
 * Kept free of SDK runtime imports so it can be unit-tested; the server
 * module turns the plan into SDK objects (`SearchWidgetItem`, `GeoFilter`).
 */
import type { FacetOptions, SearchOptions } from '@sitecore-cloudsdk/search/server';
import { parseSort } from './sort';
import type { GeoState, SearchState } from './types';

type FacetTypeOptions = NonNullable<FacetOptions['types']>[number];

export type SearchRequestPlan = {
  options: SearchOptions;
  /** Present when a geo filter should be attached (needs the SDK's GeoFilter class). */
  geo?: { attribute: string } & GeoState;
};

export type BuildOptions = {
  suggestionBlock?: string;
  geoAttribute?: string;
  /** Attributes to return per item; omit to get everything the widget returns. */
  attributes?: string[];
};

export function buildSearchRequest(
  state: SearchState,
  opts: BuildOptions = {},
): SearchRequestPlan {
  const facetTypes = Object.entries(state.facets)
    .filter(([, values]) => values.length > 0)
    .map(
      ([name, values]): FacetTypeOptions => ({
        name,
        // Values are Sitecore facet value ids (`facetid_…`) as returned in the
        // response; "or" within a facet type is the usual UX.
        filter: { type: 'or', values: values as [string, ...string[]] },
      }),
    );

  const options: SearchOptions = {
    limit: state.pageSize,
    offset: (state.page - 1) * state.pageSize,
    content: opts.attributes?.length
      ? { attributes: opts.attributes as [string, ...string[]] }
      : {},
    facet: {
      all: true,
      max: 100,
      ...(facetTypes.length
        ? { types: facetTypes as [FacetTypeOptions, ...FacetTypeOptions[]] }
        : {}),
    },
  };

  if (state.keyphrase.trim()) {
    options.query = { keyphrase: state.keyphrase.trim() };
    if (opts.suggestionBlock) {
      options.suggestion = [{ name: opts.suggestionBlock, max: 5 }];
    }
  }

  const sort = parseSort(state.sort);
  options.sort = sort
    ? { choices: true, value: [{ name: sort.name, order: sort.order }] }
    : { choices: true };

  const plan: SearchRequestPlan = { options };
  if (state.geo && opts.geoAttribute) {
    plan.geo = { attribute: opts.geoAttribute, ...state.geo };
  }
  return plan;
}

/** Preview search: small, suggestions-first request for the type-ahead panel. */
export function buildPreviewRequest(
  keyphrase: string,
  opts: { suggestionBlock?: string; limit?: number } = {},
): SearchOptions {
  return {
    query: { keyphrase: keyphrase.trim() },
    limit: opts.limit ?? 4,
    offset: 0,
    content: {},
    ...(opts.suggestionBlock
      ? { suggestion: [{ name: opts.suggestionBlock, max: 6 }] }
      : {}),
  };
}
