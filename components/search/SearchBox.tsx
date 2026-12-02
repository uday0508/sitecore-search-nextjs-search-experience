'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { ResultItem, Suggestion } from '@/lib/sitecore-search/types';

type Props = {
  value: string;
  suggestions: Suggestion[];
  onCommit: (value: string) => void;
  onSuggestionSelect: (s: Suggestion, position: number) => void;
  /** POC preview search: top hits shown under the suggestions. */
  previewItems?: ResultItem[];
  onPreviewItemSelect?: (item: ResultItem, position: number) => void;
  /** Fires on every keystroke (used to drive preview search). */
  onInputChange?: (value: string) => void;
  debounceMs?: number;
};

/**
 * Accessible search combobox (WAI-ARIA 1.2 pattern: role="combobox" on the
 * input, aria-controls → listbox). Typing commits after a debounce; Enter
 * commits immediately or picks the highlighted option.
 */
export function SearchBox({
  value,
  suggestions,
  onCommit,
  onSuggestionSelect,
  previewItems = [],
  onPreviewItemSelect,
  onInputChange,
  debounceMs = 250,
}: Props) {
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [input, setInput] = useState(value);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep the field in sync when the URL changes (back/forward, suggestion pick)
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setInput(value);
  }

  useEffect(() => {
    if (input === value) return;
    const t = setTimeout(() => onCommit(input), debounceMs);
    return () => clearTimeout(t);
  }, [input, value, onCommit, debounceMs]);

  useEffect(
    () => () => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
    },
    [],
  );

  const options: Array<
    | { kind: 'suggestion'; s: Suggestion; pos: number }
    | { kind: 'item'; item: ResultItem; pos: number }
  > = [
    ...suggestions.map((s, i) => ({ kind: 'suggestion' as const, s, pos: i + 1 })),
    ...(onPreviewItemSelect
      ? previewItems.map((item, i) => ({ kind: 'item' as const, item, pos: i + 1 }))
      : []),
  ];
  const showList = open && options.length > 0;

  const choose = (i: number) => {
    const opt = options[i];
    if (!opt) return;
    if (opt.kind === 'suggestion') {
      setInput(opt.s.text);
      onSuggestionSelect(opt.s, opt.pos);
    } else {
      onPreviewItemSelect?.(opt.item, opt.pos);
    }
    setOpen(false);
    setActiveIndex(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActiveIndex((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (showList && activeIndex >= 0) choose(activeIndex);
      else {
        onCommit(input);
        setOpen(false);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  const firstItemIndex = options.findIndex((o) => o.kind === 'item');

  return (
    <div className="relative">
      <label htmlFor={`${baseId}-input`} className="sr-only">
        Search
      </label>
      <input
        id={`${baseId}-input`}
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-haspopup="listbox"
        aria-autocomplete="list"
        aria-controls={listboxId}
        aria-activedescendant={
          showList && activeIndex >= 0 ? `${baseId}-opt-${activeIndex}` : undefined
        }
        autoComplete="off"
        placeholder="Search…"
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          onInputChange?.(e.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          blurTimer.current = setTimeout(() => setOpen(false), 150);
        }}
        className="w-full rounded-md border border-sc-border bg-sc-panel px-4 py-3 text-base shadow-sm focus:border-sc-accent focus:ring-0"
      />
      <ul
        id={listboxId}
        role="listbox"
        aria-label="Search suggestions"
        hidden={!showList}
        className="absolute left-0 right-0 top-full z-20 mt-1 max-h-96 overflow-auto rounded-md border border-sc-border bg-sc-panel shadow-lg"
      >
        {options.map((opt, i) => (
          <li
            key={opt.kind === 'suggestion' ? `s-${opt.s.text}` : `i-${opt.item.id}`}
            id={`${baseId}-opt-${i}`}
            role="option"
            aria-selected={i === activeIndex}
            onMouseDown={(e) => {
              e.preventDefault();
              choose(i);
            }}
            className={`cursor-pointer px-4 py-2 text-sm ${
              i === activeIndex ? 'bg-slate-100' : ''
            } ${i === firstItemIndex ? 'border-t border-sc-border' : ''}`}
          >
            {opt.kind === 'suggestion' ? (
              opt.s.text
            ) : (
              <span className="flex flex-col">
                <span className="font-medium text-sc-text">{opt.item.title}</span>
                {opt.item.description && (
                  <span className="truncate text-xs text-sc-muted">
                    {opt.item.description}
                  </span>
                )}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
