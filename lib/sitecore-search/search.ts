'use client';

/**
 * The only module in this repo that talks to `@sitecore-cloudsdk/search`.
 *
 * Responsibilities:
 *  - build a `SearchWidgetItem` request from app-level `SearchQueryParams`
 *  - call `getWidgetData`
 *  - map the raw widget response into the app's own `SearchExperienceResult`
 *
 * Components never import from `@sitecore-cloudsdk/search` directly — they
 * only depend on the types and functions exported here. That keeps the UI
 * layer testable without the SDK, and means an SDK upgrade or a swap to a
 * different search backend only touches this file.
 *
 * Every shape below (FacetOptions, SearchSortOptions, SearchSuggestionOptions,
 * SearchEndpointResponse, ...) was checked against the SDK's own .d.ts files
 * rather than assumed from docs prose — see the notes inline for the couple
 * of places where the real SDK types are stricter or shaped differently than
 * you might expect from the REST API docs.
 *
 * @see https://doc.sitecore.com/sdk/en/developers/latest/cloud-sdk/widgets.html
 * @see https://doc.sitecore.com/sdk/en/developers/latest/cloud-sdk/facets.html
 * @see https://doc.sitecore.com/search/en/developers/search-developer-guide/adding-suggestions.html
 */
import {
  Context,
  getWidgetData,
  SearchWidgetItem,
  WidgetRequestData,
  type FacetOptions,
  type SearchEndpointResponse,
} from '@sitecore-cloudsdk/search/browser';
import { getSitecoreSearchConfig, isSitecoreSearchConfigured } from './client';
import { fetchMockSearchResults } from './mock-data';
import {
  SearchExperienceResult,
  SearchFacet,
  SearchQueryParams,
  SearchResultItem,
  SortChoice,
} from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * `content` items in `SearchEndpointResponse` are typed `unknown[]` by the
 * SDK, because their shape depends entirely on what fields your Sitecore
 * Search entity/widget is configured to return. We read the handful of
 * conventional fields defensively and keep everything else in `attributes`.
 */
function mapContentItem(raw: unknown, index: number): SearchResultItem {
  const record: Record<string, unknown> = isRecord(raw) ? raw : {};
  const { id, title, description, url, image_url, ...rest } = record;

  return {
    id: typeof id === 'string' ? id : `result-${index}`,
    title: typeof title === 'string' ? title : 'Untitled',
    description: typeof description === 'string' ? description : undefined,
    url: typeof url === 'string' ? url : undefined,
    imageUrl: typeof image_url === 'string' ? image_url : undefined,
    attributes: rest,
  };
}

type WidgetResponse = NonNullable<SearchEndpointResponse['widgets']>[number];

function mapFacets(raw?: WidgetResponse['facet']): SearchFacet[] {
  if (!raw) return [];
  return raw.map((facet) => ({
    name: facet.name,
    label: facet.label ?? facet.name,
    values: facet.value.map((value) => ({
      id: value.id,
      // The SDK response labels each facet value `text`, not `label`.
      label: value.text ?? value.id,
      count: value.count,
    })),
  }));
}

/**
 * The SDK's sort response only returns `{ name, label }` per choice — sort
 * *direction* isn't part of the response, it's something the requester
 * chooses per request. We surface both directions as separate, clearly
 * labeled options so the UI has something concrete to select from.
 */
function mapSortChoices(raw?: WidgetResponse['sort']): SortChoice[] {
  if (!raw?.choices) return [];
  return raw.choices.flatMap((choice) => [
    { name: choice.name, label: `${choice.label} (A\u2013Z)`, order: 'asc' as const },
    { name: choice.name, label: `${choice.label} (Z\u2013A)`, order: 'desc' as const },
  ]);
}

/**
 * The SDK's suggestion response is keyed by suggestion-block name:
 * `{ [blockName]: Array<{ text, freq }> }`. We only ever request one block
 * (`config.suggestionBlockName`), so we read that single key.
 */
function mapSuggestions(
  raw: WidgetResponse['suggestion'] | undefined,
  suggestionBlockName: string,
): SearchExperienceResult['suggestions'] {
  const entries = raw?.[suggestionBlockName];
  if (!entries) return [];
  return entries.map((entry) => ({ keyphrase: entry.text }));
}

function mapResponse(response: SearchEndpointResponse | null, suggestionBlockName: string): SearchExperienceResult {
  const widget = response?.widgets?.[0];

  return {
    items: (widget?.content ?? []).map(mapContentItem),
    totalItems: widget?.total_item ?? 0,
    facets: mapFacets(widget?.facet),
    sortChoices: mapSortChoices(widget?.sort),
    suggestions: mapSuggestions(widget?.suggestion, suggestionBlockName),
  };
}

/**
 * Builds the facet filter object Sitecore Search expects from selected
 * facet IDs. Returns `{ all: true }` (request every facet, no filtering)
 * when nothing is selected yet.
 *
 * `FacetOptions.types` and each `filter.values` are typed as non-empty
 * tuples (`[T, ...T[]]`) by the SDK, which is why this only builds the
 * `types` array once we've confirmed there's at least one selected facet.
 */
type FacetTypeOptions = NonNullable<FacetOptions['types']>[number];

function buildFacetRequest(selectedFacets: SearchQueryParams['selectedFacets']): FacetOptions {
  const facetEntries = Object.entries(selectedFacets).filter(
    (entry): entry is [string, [string, ...string[]]] => Array.isArray(entry[1]) && entry[1].length > 0,
  );

  const [firstEntry, ...restEntries] = facetEntries;
  if (!firstEntry) {
    return { all: true };
  }

  const toFacetType = ([name, values]: [string, [string, ...string[]]]): FacetTypeOptions => ({
    name,
    filter: { type: 'or', values },
  });

  const types: [FacetTypeOptions, ...FacetTypeOptions[]] = [toFacetType(firstEntry), ...restEntries.map(toFacetType)];

  return { all: true, types };
}

/**
 * Fetches search results for the configured search widget.
 *
 * Falls back to local demo data when Sitecore Search is not configured
 * (see `.env.example`), so the app is runnable without credentials.
 */
export async function fetchSearchResults(params: SearchQueryParams): Promise<SearchExperienceResult> {
  if (!isSitecoreSearchConfigured()) {
    return fetchMockSearchResults(params);
  }

  const config = getSitecoreSearchConfig();
  const keyphrase = params.keyphrase.trim();

  const widgetRequest = new SearchWidgetItem(config.entity, config.widgetId, {
    content: {},
    limit: params.itemsPerPage,
    offset: (params.page - 1) * params.itemsPerPage,
    facet: buildFacetRequest(params.selectedFacets),
    ...(keyphrase ? { query: { keyphrase } } : {}),
    ...(params.sortName
      ? { sort: { value: [{ name: params.sortName, order: params.sortOrder ?? 'asc' }] } }
      : {}),
    ...(keyphrase ? { suggestion: [{ name: config.suggestionBlockName, max: 5 }] as [{ name: string; max: number }] } : {}),
  });

  const context = new Context({ locale: { language: config.language, country: config.country } });

  const response = await getWidgetData(new WidgetRequestData([widgetRequest]), context);

  return mapResponse(response, config.suggestionBlockName);
}
