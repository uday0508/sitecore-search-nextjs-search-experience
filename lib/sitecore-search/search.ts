import { getSearchConfig, assertSearchConfigured } from './client';
import { getMockResult } from './mock-data';
import type {
  Facet,
  ResultItem,
  SearchExperienceResult,
  SearchState,
  Suggestion,
} from './types';

async function loadSearchSdk() {
  return import('@sitecore-cloudsdk/search/browser');
}

export async function searchExperience(
  state: SearchState,
): Promise<SearchExperienceResult> {
  const cfg = getSearchConfig();
  if (!cfg.enabled) return getMockResult(state);

  assertSearchConfigured();

  const {
    Context,
    SearchWidgetItem,
    WidgetRequestData,
    getWidgetData,
  } = await loadSearchSdk();

  const context = new Context({
    locale: {
      language: state.locale.language,
      country: state.locale.country,
    },
  });
  // Build widget request with all facets
  const widget = new SearchWidgetItem(cfg.entity, cfg.widgetId, {
    query: { keyphrase: state.keyphrase },
    content: {},
    limit: state.pageSize,
    offset: (state.page - 1) * state.pageSize,
    facet: { all: true },
  });

  // Sort — SearchSortOptions requires "value" array
  if (state.sort) {
    widget.sort = {
      value: [{ name: state.sort }],
    };
  }

  // Suggestions on the same widget
  widget.suggestion = [{ name: cfg.suggestionBlock, max: 5 }];

  const raw = await getWidgetData(new WidgetRequestData([widget]), context);

  return mapSearchResponse((raw ?? {}) as RawResponse, state);
}

// ---- Mapping ----

type RawResponse = {
  total_item?: number;
  content?: unknown[];
  facet?: Array<{
    name: string;
    label?: string;
    value?: Array<{ text?: string; value?: string; count?: number }>;
  }>;
  sort?: { choice?: Array<{ name: string; label?: string }> };
  suggestion?: Record<string, Suggestion[]>;
};

export function mapSearchResponse(
  raw: RawResponse,
  state: SearchState,
): SearchExperienceResult {
  const items: ResultItem[] = (raw.content ?? []).map((c, idx) =>
    mapContentItem(c, idx),
  );

  const facets: Facet[] = (raw.facet ?? []).map((f) => ({
    name: f.name,
    label: f.label ?? f.name,
    values: (f.value ?? []).map((v) => ({
      value: v.value ?? v.text ?? '',
      label: v.text ?? v.value ?? '',
      count: v.count,
    })),
  }));

  const sortChoices = mapSortChoices(raw.sort?.choice ?? []);
  const suggestionsObj = raw.suggestion ?? {};
  const suggestions = Object.values(suggestionsObj).flat();

  return {
    items,
    total: raw.total_item ?? items.length,
    page: state.page,
    pageSize: state.pageSize,
    facets,
    sortChoices,
    suggestions,
  };
}

function mapContentItem(c: unknown, idx: number): ResultItem {
  const o = (c ?? {}) as Record<string, unknown>;
  const str = (k: string) =>
    typeof o[k] === 'string' ? (o[k] as string) : undefined;
  return {
    id: str('id') ?? str('entity_id') ?? String(idx),
    title: str('title') ?? str('name') ?? 'Untitled',
    description: str('description') ?? str('summary'),
    url: str('url') ?? str('source_url'),
    imageUrl: str('image_url'),
    attributes: o,
  };
}

function mapSortChoices(
  choices: Array<{ name: string; label?: string }>,
): SearchExperienceResult['sortChoices'] {
  return choices.flatMap((c) => [
    { name: c.name, label: `${c.label ?? c.name} (A–Z)` },
    { name: `${c.name}__desc`, label: `${c.label ?? c.name} (Z–A)` },
  ]);
}