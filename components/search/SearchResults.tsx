'use client';

import { SearchResultItem } from '@/lib/sitecore-search/types';

export interface SearchResultsProps {
  status: 'idle' | 'loading' | 'success' | 'empty' | 'error';
  items: SearchResultItem[];
  errorMessage?: string;
  onResultClick: (item: SearchResultItem, index: number) => void;
}

export default function SearchResults({ status, items, errorMessage, onResultClick }: SearchResultsProps) {
  if (status === 'loading') {
    return (
      <div className="search-state" role="status" aria-live="polite">
        Loading results…
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="search-state" role="alert">
        <p>Something went wrong loading search results{errorMessage ? `: ${errorMessage}` : '.'}</p>
      </div>
    );
  }

  if (status === 'empty') {
    return (
      <div className="search-state">
        <p>No results found. Try a different keyphrase or clear your filters.</p>
      </div>
    );
  }

  if (status === 'idle') {
    return null;
  }

  return (
    <ul className="search-results">
      {items.map((item, index) => (
        <li key={item.id} className="search-result-card">
          <a href={item.url ?? '#'} onClick={() => onResultClick(item, index)}>
            <h3>{item.title}</h3>
          </a>
          {item.description && <p>{item.description}</p>}
        </li>
      ))}
    </ul>
  );
}
