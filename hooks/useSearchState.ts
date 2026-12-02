'use client';

import { useCallback, useMemo, useOptimistic, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  parseSearchParams,
  serializeSearchState,
  SEARCH_DEFAULTS,
} from '@/lib/sitecore-search/url';
import type { GeoState, Locale, SearchState } from '@/lib/sitecore-search/types';

export function useSearchState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const committed = useMemo(() => parseSearchParams(searchParams), [searchParams]);
  // React 19: controls reflect the new state immediately while the server
  // renders the results for it; falls back to the URL state when it lands.
  const [state, setOptimisticState] = useOptimistic(committed);

  const setState = useCallback(
    (
      patch:
        | Partial<SearchState>
        | ((s: SearchState) => Partial<SearchState>),
    ) => {
      const next: SearchState = {
        ...state,
        ...(typeof patch === 'function' ? patch(state) : patch),
      };
      const qs = serializeSearchState(next);
      if (qs === serializeSearchState(state)) return; // no-op navigation
      startTransition(() => {
        setOptimisticState(next);
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    },
    [state, pathname, router, setOptimisticState],
  );

  const setKeyphrase = useCallback(
    (q: string) => setState({ keyphrase: q, page: 1 }),
    [setState],
  );
  const setPage = useCallback((page: number) => setState({ page }), [setState]);
  const setSort = useCallback(
    (sort?: string) => setState({ sort, page: 1 }),
    [setState],
  );
  const setLocale = useCallback(
    (locale: Locale) => setState({ locale, page: 1 }),
    [setState],
  );
  const setGeo = useCallback(
    (geo?: GeoState) => setState({ geo, page: 1 }),
    [setState],
  );
  const toggleFacet = useCallback(
    (name: string, value: string) =>
      setState((s) => {
        const current = s.facets[name] ?? [];
        const nextValues = current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value];
        const facets = { ...s.facets };
        if (nextValues.length) facets[name] = nextValues;
        else delete facets[name];
        return { facets, page: 1 };
      }),
    [setState],
  );
  const clearAll = useCallback(
    () =>
      setState((s) => ({
        ...SEARCH_DEFAULTS,
        keyphrase: s.keyphrase,
        locale: s.locale,
      })),
    [setState],
  );

  return {
    state,
    isPending,
    setKeyphrase,
    setPage,
    setSort,
    setLocale,
    setGeo,
    toggleFacet,
    clearAll,
  };
}
