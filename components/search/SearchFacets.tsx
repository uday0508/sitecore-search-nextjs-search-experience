'use client';

import { SearchFacet, SelectedFacets } from '@/lib/sitecore-search/types';

export interface SearchFacetsProps {
  facets: SearchFacet[];
  selectedFacets: SelectedFacets;
  onToggle: (facetName: string, valueId: string) => void;
}

export default function SearchFacets({ facets, selectedFacets, onToggle }: SearchFacetsProps) {
  if (facets.length === 0) {
    return null;
  }

  return (
    <aside className="search-facets" aria-label="Filter results">
      {facets.map((facet) => (
        <fieldset key={facet.name}>
          <h3>{facet.label}</h3>
          {facet.values.map((value) => {
            const checked = selectedFacets[facet.name]?.includes(value.id) ?? false;
            return (
              <label key={value.id}>
                <input type="checkbox" checked={checked} onChange={() => onToggle(facet.name, value.id)} />
                {value.label}
                {typeof value.count === 'number' && <span> ({value.count})</span>}
              </label>
            );
          })}
        </fieldset>
      ))}
    </aside>
  );
}
