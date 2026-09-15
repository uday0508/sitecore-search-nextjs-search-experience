'use client';

import type { ResultItem } from '@/lib/sitecore-search/types';

type Props = {
  loading: boolean;
  error: string | null;
  items: ResultItem[];
  onResultClick: (item: ResultItem, position: number) => void;
};

export function SearchResults({
  loading,
  error,
  items,
  onResultClick,
}: Props) {
  if (error)
    return (
      <p role="alert" className="rounded-md bg-red-50 p-4 text-sm text-red-700">
        Something went wrong: {error}
      </p>
    );

  if (loading)
    return (
      <p aria-live="polite" className="text-sm text-sc-muted">
        Loading…
      </p>
    );

  if (!items.length)
    return (
      <p aria-live="polite" className="text-sm text-sc-muted">
        No results. Try a different keyphrase.
      </p>
    );

  return (
    <ul className="space-y-4">
      {items.map((item, i) => (
        <li
          key={item.id}
          className="rounded-lg border border-sc-border bg-sc-panel p-4 shadow-sm"
        >
          <a
            href={item.url ?? '#'}
            onClick={(e) => {
              e.preventDefault();
              onResultClick(item, i + 1);
              if (item.url) window.location.href = item.url;
            }}
            className="text-lg font-semibold text-sc-text hover:text-sc-accent"
          >
            {item.title}
          </a>
          {item.description && (
            <p className="mt-1 text-sm text-sc-muted">{item.description}</p>
          )}
        </li>
      ))}
    </ul>
  );
}