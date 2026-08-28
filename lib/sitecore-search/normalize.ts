import type {
  FacetValue,
  SearchFacet,
  SearchResponseModel,
  SearchResult
} from "./types";

type UnknownRecord = Record<string, unknown>;

function record(value: unknown): UnknownRecord {
  return value !== null && typeof value === "object"
    ? (value as UnknownRecord)
    : {};
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function numberValue(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function normalizeSearchResponse(
  response: unknown,
  requestedOffset: number,
  requestedLimit: number
): SearchResponseModel {
  const root = record(response);
  const widgets = Array.isArray(root.widgets) ? root.widgets : [];
  const widget = record(widgets[0]);

  const content = Array.isArray(widget.content) ? widget.content : [];
  const results: SearchResult[] = content.map((item, index) => {
    const value = record(item);

    return {
      ...value,
      id: stringValue(value.id) ?? `result-${index}`,
      title:
        stringValue(value.title) ??
        stringValue(value.name) ??
        "Untitled result",
      description:
        stringValue(value.description) ??
        stringValue(value.subtitle),
      url: stringValue(value.url),
      imageUrl:
        stringValue(value.image_url) ??
        stringValue(value.imageUrl),
      type: stringValue(value.type),
      sourceId: stringValue(value.source_id)
    };
  });

  const rawFacets = Array.isArray(widget.facet) ? widget.facet : [];

  const facets: SearchFacet[] = rawFacets.map((facet) => {
    const value = record(facet);
    const rawValues = Array.isArray(value.value) ? value.value : [];

    const facetValues = rawValues
      .map((item): FacetValue | null => {
        const entry = record(item);

        const text =
          stringValue(entry.text) ??
          stringValue(entry.label);

        if (!text) {
          return null;
        }

        return {
          id: stringValue(entry.id),
          text,
          count: numberValue(entry.count)
        };
      })
      .filter((item): item is FacetValue => item !== null);

    return {
      name: stringValue(value.name) ?? "unknown",
      label: stringValue(value.label),
      value: facetValues
    };
  });

  return {
    results,
    facets,
    total: numberValue(widget.total_item, results.length),
    offset: numberValue(widget.offset, requestedOffset),
    limit: numberValue(widget.limit, requestedLimit)
  };
}
