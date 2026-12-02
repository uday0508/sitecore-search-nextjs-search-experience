'use client';

import type { Facet, SearchState } from '@/lib/sitecore-search/types';

type Props = {
  state: SearchState;
  facets: Facet[];
  onRemoveFacet: (name: string, value: string) => void;
  onClearGeo: () => void;
  onClearAll: () => void;
};

/** Removable chips for the active facet / geo filters. */
export function ActiveFilters({ state, facets, onRemoveFacet, onClearGeo, onClearAll }: Props) {
  const chips = Object.entries(state.facets).flatMap(([name, ids]) => {
    const facet = facets.find((f) => f.name === name);
    return ids.map((id) => ({
      key: `${name}:${id}`,
      label: `${facet?.label ?? name}: ${facet?.values.find((v) => v.value === id)?.label ?? id}`,
      remove: () => onRemoveFacet(name, id),
    }));
  });
  if (state.geo) {
    chips.push({
      key: 'geo',
      label: `Within ${state.geo.radiusKm} km of you`,
      remove: onClearGeo,
    });
  }
  if (!chips.length) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips.map((c) => (
        <button
          key={c.key}
          type="button"
          onClick={c.remove}
          aria-label={`Remove filter ${c.label}`}
          className="rounded-full border border-sc-border bg-sc-panel px-3 py-1 text-xs hover:border-sc-accent"
        >
          {c.label} <span aria-hidden>×</span>
        </button>
      ))}
      <button type="button" onClick={onClearAll} className="text-xs text-sc-accent underline">
        Clear all
      </button>
    </div>
  );
}
