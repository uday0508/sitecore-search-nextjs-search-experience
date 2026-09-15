'use client';

import type { SortChoice } from '@/lib/sitecore-search/types';

type Props = {
  choices: SortChoice[];
  value?: string;
  onChange: (value?: string) => void;
};

export function SearchSort({ choices, value, onChange }: Props) {
  if (!choices.length) return null;
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-sc-muted">Sort:</span>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="rounded-md border border-sc-border bg-sc-panel px-3 py-1.5 text-sm"
      >
        <option value="">Default</option>
        {choices.map((c) => (
          <option key={c.name} value={c.name}>
            {c.label}
          </option>
        ))}
      </select>
    </label>
  );
}