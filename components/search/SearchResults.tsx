'use client';

import type { MouseEvent } from 'react';
import type { ResultItem } from '@/lib/sitecore-search/types';

type Props = {
  loading: boolean;
  error: string | null;
  items: ResultItem[];
  keyphrase?: string;
  /** Called before navigation; return a promise to delay it briefly (event delivery). */
  onResultClick: (item: ResultItem, position: number) => void | Promise<unknown>;
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function Highlight({ text, term }: { text: string; term?: string }) {
  const t = term?.trim();
  if (!t) return <>{text}</>;
  const words = t.split(/\s+/).filter((w) => w.length > 1).map(escapeRe);
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`(${words.join('|')})`, 'gi');
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 === 1 ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>,
      )}
    </>
  );
}

export function SearchResults({ loading, error, items, keyphrase, onResultClick }: Props) {
  if (error)
    return (
      <p role="alert" className="rounded-md bg-red-50 p-4 text-sm text-red-700">
        {error}
      </p>
    );

  if (!items.length && loading)
    return (
      <p aria-live="polite" className="text-sm text-sc-muted">
        Loading…
      </p>
    );

  if (!items.length)
    return (
      <p aria-live="polite" className="text-sm text-sc-muted">
        No results. Try a different keyphrase or remove a filter.
      </p>
    );

  const onClick = (e: MouseEvent<HTMLAnchorElement>, item: ResultItem, position: number) => {
    const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
    const pending = onResultClick(item, position);
    if (!plain || !item.url) return; // new tab etc. — let the browser handle it
    e.preventDefault();
    // Give the click event up to 300 ms to leave before navigating.
    void Promise.race([pending, new Promise((r) => setTimeout(r, 300))]).finally(() => {
      window.location.assign(item.url!);
    });
  };

  return (
    <ul className={`space-y-4 transition-opacity ${loading ? 'opacity-60' : ''}`}>
      {items.map((item, i) => (
        <li
          key={`${item.entity}:${item.id}`}
          className="flex gap-4 rounded-lg border border-sc-border bg-sc-panel p-4 shadow-sm"
        >
          {item.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- arbitrary remote hosts from the index
            <img
              src={item.imageUrl}
              alt=""
              loading="lazy"
              className="h-16 w-16 shrink-0 rounded object-cover"
            />
          )}
          <div className="min-w-0">
            <a
              href={item.url ?? '#'}
              onClick={(e) => onClick(e, item, i + 1)}
              className="text-lg font-semibold text-sc-text hover:text-sc-accent"
            >
              <Highlight text={item.title} term={keyphrase} />
            </a>
            {item.description && (
              <p className="mt-1 text-sm text-sc-muted">{item.description}</p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
