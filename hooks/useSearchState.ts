'use client';

import { useCallback, useMemo, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  parseSearchParams,
  serializeSearchState,
  SEARCH_DEFAULTS,
} from '@/lib/sitecore-search/url';
import type { Locale, SearchState } from '@/lib/sitecore-search/types';

export function useSearchState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const state = useMemo(() => parseSearchParams(searchParams), [searchParams]);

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
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    },
    [state, pathname, router],
  );

  return {
    state,
    isPending,
    setKeyphrase: (q: string) => setState({ keyphrase: q, page: 1 }),
    setPage: (page: number) => setState({ page }),
    setSort: (sort?: string) => setState({ sort, page: 1 }),
    setLocale: (locale: Locale) => setState({ locale, page: 1 }),
    toggleFacet: (name: string, value: string) =>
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
    clearAll: () => setState({ ...SEARCH_DEFAULTS }),
  };
}