'use client';

import { useEffect, useRef, useState } from 'react';
import { SearchSuggestion } from '@/lib/sitecore-search/types';

export interface SearchBoxProps {
  value: string;
  suggestions: SearchSuggestion[];
  onChange: (keyphrase: string) => void;
  onSubmit: (keyphrase: string) => void;
  onSuggestionSelect: (keyphrase: string) => void;
}

/**
 * Controlled search input. Debounces keystrokes before calling `onChange`
 * (which triggers a search request in the parent), and shows a suggestions
 * dropdown driven entirely by the `suggestions` prop — this component has
 * no knowledge of Sitecore Search itself.
 */
export default function SearchBox({ value, suggestions, onChange, onSubmit, onSuggestionSelect }: SearchBoxProps) {
  const [draft, setDraft] = useState(value);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  function handleInputChange(next: string) {
    setDraft(next);
    setShowSuggestions(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onChange(next), 300);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setShowSuggestions(false);
    onSubmit(draft);
  }

  function handleSuggestionClick(keyphrase: string) {
    setDraft(keyphrase);
    setShowSuggestions(false);
    onSuggestionSelect(keyphrase);
  }

  return (
    <form className="search-box" role="search" onSubmit={handleSubmit}>
      <label htmlFor="search-input" className="visually-hidden">
        Search
      </label>
      <input
        id="search-input"
        type="search"
        autoComplete="off"
        placeholder="Search…"
        value={draft}
        onChange={(event) => handleInputChange(event.target.value)}
        onFocus={() => setShowSuggestions(true)}
        onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
        aria-autocomplete="list"
        aria-controls="search-suggestions"
      />
      {showSuggestions && suggestions.length > 0 && (
        <ul className="search-box__suggestions" id="search-suggestions" role="listbox">
          {suggestions.map((suggestion) => (
            <li key={suggestion.keyphrase} role="option" aria-selected={suggestion.keyphrase === draft}>
              <button type="button" onMouseDown={() => handleSuggestionClick(suggestion.keyphrase)}>
                {suggestion.keyphrase}
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
