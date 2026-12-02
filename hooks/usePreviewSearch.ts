'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale, ResultItem, Suggestion } from '@/lib/sitecore-search/types';

type PreviewState = { items: ResultItem[]; suggestions: Suggestion[]; total: number };
const EMPTY: PreviewState = { items: [], suggestions: [], total: 0 };

/**
 * POC preview search: debounced calls to /api/preview while the visitor types,
 * cancelling stale requests. Returns suggestions + top hits.
 */
export function usePreviewSearch(locale: Locale, debounceMs = 150) {
  const [keyphrase, setKeyphrase] = useState('');
  const [result, setResult] = useState<PreviewState>(EMPTY);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const q = keyphrase.trim();
    if (q.length < 2) {
      abortRef.current?.abort();
      return;
    }
    const t = setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const params = new URLSearchParams({ q, lang: `${locale.language}-${locale.country}` });
        const res = await fetch(`/api/preview?${params}`, { signal: ctrl.signal });
        if (!res.ok) return;
        const json = (await res.json()) as PreviewState;
        setResult({
          items: json.items ?? [],
          suggestions: json.suggestions ?? [],
          total: json.total ?? 0,
        });
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') setResult(EMPTY);
      }
    }, debounceMs);
    return () => clearTimeout(t);
  }, [keyphrase, locale.language, locale.country, debounceMs]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const query = useCallback((q: string) => setKeyphrase(q), []);
  const visible = keyphrase.trim().length >= 2 ? result : EMPTY;
  return { ...visible, query };
}
