'use client';

import { SortChoice } from '@/lib/sitecore-search/types';

export interface SearchSortProps {
  sortChoices: SortChoice[];
  /** Currently selected choice, or undefined for relevance (no explicit sort). */
  value?: Pick<SortChoice, 'name' | 'order'>;
  onChange: (choice: SortChoice | undefined) => void;
}

function choiceKey(choice: Pick<SortChoice, 'name' | 'order'>): string {
  return `${choice.name}:${choice.order}`;
}

export default function SearchSort({ sortChoices, value, onChange }: SearchSortProps) {
  if (sortChoices.length === 0) {
    return null;
  }

  return (
    <label>
      Sort by{' '}
      <select
        value={value ? choiceKey(value) : ''}
        onChange={(event) => {
          const choice = sortChoices.find((c) => choiceKey(c) === event.target.value);
          onChange(choice);
        }}
      >
        <option value="">Relevance</option>
        {sortChoices.map((choice) => (
          <option key={choiceKey(choice)} value={choiceKey(choice)}>
            {choice.label}
          </option>
        ))}
      </select>
    </label>
  );
}
