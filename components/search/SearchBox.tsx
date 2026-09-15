'use client';

import { useEffect, useId, useState, useRef } from 'react';
import type { Suggestion } from '@/lib/sitecore-search/types';

type Props = {
  value: string;
  suggestions: Suggestion[];
  onCommit: (value: string) => void;
  onSuggestionSelect: (s: Suggestion) => void;
};

export function SearchBox({
  value,
  suggestions,
  onCommit,
  onSuggestionSelect,
}: Props) {
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [input, setInput] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setInput(value), [value]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (input !== value) onCommit(input);
    }, 250);
    return () => clearTimeout(t);
  }, [input, value, onCommit]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      onSuggestionSelect(suggestions[activeIndex]);
      setOpen(false);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div
      role="combobox"
      aria-expanded={open}
      aria-haspopup="listbox"
      aria-owns={listboxId}
      className="relative"
    >
      <input
        ref={inputRef}
        type="search"
        role="searchbox"
        aria-autocomplete="list"
        aria-controls={listboxId}
        aria-activedescendant={
          activeIndex >= 0 ? `${baseId}-opt-${activeIndex}` : undefined
        }
        placeholder="Search…"
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className="w-full rounded-md border border-sc-border bg-sc-panel px-4 py-3 text-base shadow-sm focus:border-sc-accent focus:ring-0"
      />
      {open && suggestions.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-full z-10 mt-1 max-h-72 overflow-auto rounded-md border border-sc-border bg-sc-panel shadow-lg"
        >
          {suggestions.map((s, i) => (
            <li
              key={s.text}
              id={`${baseId}-opt-${i}`}
              role="option"
              aria-selected={i === activeIndex}
              onMouseDown={(e) => {
                e.preventDefault();
                onSuggestionSelect(s);
                setOpen(false);
              }}
              className={`cursor-pointer px-4 py-2 text-sm ${
                i === activeIndex ? 'bg-slate-100' : ''
              }`}
            >
              {s.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}