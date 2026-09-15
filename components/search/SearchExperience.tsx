'use client';

import { useCallback, useEffect, useState } from 'react';
import { SearchBox } from './SearchBox';
import { SearchFacets } from './SearchFacets';
import { SearchSort } from './SearchSort';
import { SearchPagination } from './SearchPagination';
import { LocaleSwitch } from './LocaleSwitch';
import { SearchResults } from './SearchResults';
import { useSearchState } from '@/hooks/useSearchState';
import { fetchSearch } from '@/lib/sitecore-search/search-client';
import {
  trackItemClick,
  trackPageView,
  trackSuggestionClick,
  trackFacetClick,
  trackWidgetView,
  trackNavigationClick,
} from '@/lib/sitecore-search/events';
import { getSearchConfig } from '@/lib/sitecore-search/client';
import type {
  ResultItem,
  SearchExperienceResult,
  SearchState,
  Suggestion,
} from '@/lib/sitecore-search/types';

type Props = {
  initialState: SearchState;
  initialData: SearchExperienceResult;
};

export function SearchExperience({ initialState, initialData }: Props) {
  const {
    state, isPending, setKeyphrase, setPage, setSort, toggleFacet, setLocale,
  } = useSearchState();
  const [data, setData] = useState<SearchExperienceResult>(initialData);
  const [error, setError] = useState<string | null>(null);

  const cfg = getSearchConfig();
  const widgetId = cfg.widgetId || 'default';

  useEffect(() => {
    const controller = new AbortController();
    setError(null);

    fetchSearch(state, controller.signal)
      .then((res) => {
        setData(res);
        trackWidgetView({
          widgetId,
          pathname: '/search',
          keyword: state.keyphrase,
          numResults: res.items.length,
          totalResults: res.total,
          numRequested: state.pageSize,
          items: res.items.map((item) => ({
            id: item.id,
            entity: 'content',
          })),
        });
      })
      .catch((e) => {
        if (e?.name === 'AbortError') return;
        setError(String(e?.message ?? e));
      });

    trackPageView(state);

    return () => controller.abort();
  }, [state, widgetId]);

  // Full item-click payload per Sitecore docs
  const onResultClick = useCallback(
    (item: ResultItem, position: number) => {
      trackItemClick({
        pathname: item.url ?? '/',
        itemPosition: position,
        entity: 'content',
        entityId: item.id,
        widgetId,
        keyword: state.keyphrase,
        numResults: data.items.length,
        totalResults: data.total,
        numRequested: state.pageSize,
      });
    },
    [
      state.keyphrase,
      state.pageSize,
      data.items.length,
      data.total,
      widgetId,
    ],
  );

  const onSuggestionSelect = useCallback(
    (s: Suggestion) => {
      trackSuggestionClick({
        text: s.text,
        widgetId,
        keyword: state.keyphrase,
        pathname: '/search',
      });
      setKeyphrase(s.text);
    },
    [state.keyphrase, widgetId, setKeyphrase],
  );

  const onFacetToggle = useCallback(
    (name: string, value: string) => {
      trackFacetClick({
        facetName: name,
        facetValue: value,
        widgetId,
        keyword: state.keyphrase,
        pathname: '/search',
      });
      toggleFacet(name, value);
    },
    [state.keyphrase, widgetId, toggleFacet],
  );

  // FIXED: Track pagination clicks [citation:11]
  const onPageChange = useCallback(
    (page: number) => {
      trackNavigationClick({
        widgetId,
        pathname: '/search',
        itemPosition: page,
      });
      setPage(page);
    },
    [widgetId, setPage],
  );

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <SearchBox
        value={state.keyphrase}
        suggestions={data.suggestions ?? []}
        onCommit={setKeyphrase}
        onSuggestionSelect={onSuggestionSelect}
      />

      <div className="mt-6 flex flex-col gap-6 md:flex-row">
        <aside className="w-full shrink-0 md:w-56">
          <SearchFacets
            facets={data.facets}
            selected={state.facets}
            onToggle={onFacetToggle}
          />
        </aside>

        <section className="flex-1">
          <div className="mb-3 flex items-center justify-between gap-4">
            <span aria-live="polite" className="text-sm text-sc-muted">
              Showing {data.items.length} of {data.total}
            </span>
            <div className="flex items-center gap-4">
              <LocaleSwitch value={state.locale} onChange={setLocale} />
              <SearchSort choices={data.sortChoices} value={state.sort} onChange={setSort} />
            </div>
          </div>

          <SearchResults
            loading={isPending}
            error={error}
            items={data.items}
            onResultClick={onResultClick}
          />

          <SearchPagination
            page={state.page}
            pageSize={state.pageSize}
            total={data.total}
            onPageChange={onPageChange}
          />
        </section>
      </div>
    </div>
  );
}