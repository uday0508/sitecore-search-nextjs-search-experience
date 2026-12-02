/**
 * Maps the Cloud SDK `getWidgetData` response to the UI model.
 *
 * Response shape (SearchEndpointResponse):
 *   { dt, ts, widgets: [{ rfk_id, entity, content, total_item, facet,
 *                         sort: { choices }, suggestion: { [block]: [...] } }] }
 */
import { encodeSort } from './sort';
import type {
  Facet,
  ResultItem,
  SearchExperienceResult,
  SearchState,
  SortChoice,
  Suggestion,
} from './types';

type RawFacetValue = { id?: string; text?: string; count?: number };
type RawWidget = {
  rfk_id?: string;
  entity?: string;
  content?: unknown[];
  total_item?: number;
  facet?: Array<{ name: string; label?: string; value?: RawFacetValue[] }>;
  sort?: { choices?: Array<{ name: string; label?: string }> };
  suggestion?: Record<string, Suggestion[]>;
};
export type RawSearchResponse = { widgets?: RawWidget[] } | null | undefined;

export function pickWidget(raw: RawSearchResponse, widgetId?: string): RawWidget {
  const widgets = raw?.widgets ?? [];
  return (
    (widgetId && widgets.find((w) => w.rfk_id === widgetId)) || widgets[0] || {}
  );
}

export function mapSearchResponse(
  raw: RawSearchResponse,
  state: SearchState,
  widgetId?: string,
): SearchExperienceResult {
  const w = pickWidget(raw, widgetId);
  const entity = w.entity ?? 'content';

  const items: ResultItem[] = (w.content ?? []).map((c, idx) =>
    mapContentItem(c, idx, entity),
  );

  const facets: Facet[] = (w.facet ?? []).map((f) => ({
    name: f.name,
    label: f.label ?? f.name,
    values: (f.value ?? [])
      .filter((v) => v.id || v.text)
      .map((v) => ({
        // The id is what Sitecore expects back in facet.types[].filter.values
        value: v.id ?? v.text ?? '',
        label: v.text ?? v.id ?? '',
        count: v.count,
      })),
  }));

  return {
    items,
    total: w.total_item ?? items.length,
    page: state.page,
    pageSize: state.pageSize,
    facets,
    sortChoices: mapSortChoices(w.sort?.choices ?? []),
    suggestions: dedupeSuggestions(Object.values(w.suggestion ?? {}).flat()),
    source: 'sitecore',
  };
}

export function mapContentItem(c: unknown, idx: number, entity = 'content'): ResultItem {
  const o = (c ?? {}) as Record<string, unknown>;
  const str = (k: string) =>
    typeof o[k] === 'string' && (o[k] as string).trim() ? (o[k] as string) : undefined;
  return {
    id: str('id') ?? str('entity_id') ?? String(idx),
    entity,
    title: str('title') ?? str('name') ?? 'Untitled',
    description: str('description') ?? str('summary') ?? str('subtitle'),
    url: str('url') ?? str('source_url') ?? str('product_url'),
    imageUrl: str('image_url') ?? str('image'),
    attributes: o,
  };
}

/** Each configured sort option is offered in both directions. */
export function mapSortChoices(
  choices: Array<{ name: string; label?: string }>,
): SortChoice[] {
  return choices.flatMap((c) => {
    const label = c.label ?? c.name;
    return [
      { name: encodeSort(c.name, 'asc'), label: `${label} ↑` },
      { name: encodeSort(c.name, 'desc'), label: `${label} ↓` },
    ];
  });
}

function dedupeSuggestions(list: Suggestion[]): Suggestion[] {
  const seen = new Set<string>();
  return list.filter((s) => {
    const k = s.text?.toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
