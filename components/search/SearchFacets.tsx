'use client';

import type { Facet } from '@/lib/sitecore-search/types';

type Props = {
  facets: Facet[];
  selected: Record<string, string[]>;
  onToggle: (name: string, value: string) => void;
};

export function SearchFacets({ facets, selected, onToggle }: Props) {
  if (!facets.length) return null;

  return (
    <div className="space-y-6">
      {facets.map((facet) => (
        <fieldset key={facet.name} className="border-0 p-0">
          <legend className="mb-2 text-sm font-semibold uppercase tracking-wide text-sc-muted">
            {facet.label}
          </legend>
          <div className="space-y-1">
            {facet.values.map((v) => {
              const checked =
                selected[facet.name]?.includes(v.value) ?? false;
              return (
                <label
                  key={v.value}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggle(facet.name, v.value)}
                    className="h-4 w-4 rounded border-sc-border text-sc-accent focus:ring-0"
                  />
                  <span>
                    {v.label}
                    {typeof v.count === 'number' && (
                      <span className="ml-1 text-sc-muted">({v.count})</span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}