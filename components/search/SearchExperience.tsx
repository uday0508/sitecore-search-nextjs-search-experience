'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SearchBox } from './SearchBox';
import { SearchFacets } from './SearchFacets';
import { SearchSort } from './SearchSort';
import { SearchPagination } from './SearchPagination';
import { LocaleSwitch } from './LocaleSwitch';
import { SearchResults } from './SearchResults';
import { GeoFilterControl } from './GeoFilterControl';
import { ActiveFilters } from './ActiveFilters';
import { useSearchState } from '@/hooks/useSearchState';
import { usePreviewSearch } from '@/hooks/usePreviewSearch';
import { useTrackingReady } from '@/hooks/useTrackingReady';
import {
  trackFacetClick,
  trackItemClick,
  trackPageView,
  trackSuggestionClick,
  trackWidgetView,
  type ResultsSnapshot,
} from '@/lib/sitecore-search/events';
import { serializeSearchState } from '@/lib/sitecore-search/url';
import type {
  PublicSearchSettings,
  ResultItem,
  SearchExperienceResult,
  SearchState,
  Suggestion,
} from '@/lib/sitecore-search/types';

type Props = {
  initialState: SearchState;
  /** Server-rendered result for the current URL (null if the request failed). */
  initialData: SearchExperienceResult | null;
  initialError?: string | null;
  settings: PublicSearchSettings;
};

const PATHNAME = '/search';

const EMPTY: SearchExperienceResult = {
  items: [],
  total: 0,
  page: 1,
  pageSize: 12,
  facets: [],
  sortChoices: [],
  suggestions: [],
  source: 'mock',
};

/**
 * Data flow: URL state → router.replace → the /search Server Component
 * re-renders and fetches from Sitecore once → new `initialData` props here.
 * There is no second client-side fetch for the same state.
 */
export function SearchExperience({ initialData, initialError, settings }: Props) {
  const { state, isPending, setKeyphrase, setPage, setSort, toggleFacet, setLocale, setGeo, clearAll } =
    useSearchState();
  const data = initialData ?? EMPTY;
  const trackingReady = useTrackingReady();
  const preview = usePreviewSearch(state.locale);
  const previewQuery = preview.query;
  const [typed, setTyped] = useState(state.keyphrase);

  const snapshot: ResultsSnapshot = useMemo(
    () => ({
      widgetId: settings.widgetId,
      pathname: PATHNAME,
      // Describe the result set that is actually on screen
      state: { ...state, page: data.page, pageSize: data.pageSize },
      items: data.items,
      total: data.total,
    }),
    [settings.widgetId, state, data],
  );

  // ---- View events: once per rendered result set (and once tracking is on)
  const lastViewKey = useRef<string | null>(null);
  const stateKey = serializeSearchState(state);
  useEffect(() => {
    if (!trackingReady || isPending || !initialData) return;
    const key = `${stateKey}|${data.total}|${data.items.map((i) => i.id).join(',')}`;
    if (lastViewKey.current === key) return;
    lastViewKey.current = key;
    void trackPageView(snapshot.state);
    void trackWidgetView(snapshot);
  }, [trackingReady, isPending, initialData, stateKey, data, snapshot]);

  // ---- Interactions
  const onResultClick = useCallback(
    (item: ResultItem, position: number) => trackItemClick(snapshot, item, position),
    [snapshot],
  );

  const onSuggestionSelect = useCallback(
    (s: Suggestion, position: number) => {
      void trackSuggestionClick(
        { ...snapshot, state: { ...snapshot.state, keyphrase: typed } },
        { text: s.text, block: settings.suggestionBlock, position },
      );
      setKeyphrase(s.text);
    },
    [snapshot, typed, settings.suggestionBlock, setKeyphrase],
  );

  const onPreviewItemSelect = useCallback(
    async (item: ResultItem, position: number) => {
      const tracked = trackItemClick(
        {
          widgetId: settings.previewWidgetId,
          pathname: PATHNAME,
          state: { ...state, keyphrase: typed, page: 1, pageSize: preview.items.length || 4 },
          items: preview.items,
          total: preview.total,
        },
        item,
        position,
      );
      // Give the event up to 300 ms, never block navigation on analytics.
      await Promise.race([tracked, new Promise((r) => setTimeout(r, 300))]);
      if (item.url) window.location.assign(item.url);
    },
    [settings.previewWidgetId, state, typed, preview.items, preview.total],
  );

  const onFacetToggle = useCallback(
    (name: string, value: string) => {
      const facetPosition = data.facets.findIndex((f) => f.name === name);
      const facet = data.facets[facetPosition];
      const valuePosition = facet?.values.findIndex((v) => v.value === value) ?? -1;
      const isSelecting = !(state.facets[name] ?? []).includes(value);
      if (facet && isSelecting) {
        void trackFacetClick(snapshot, {
          facetName: name,
          facetLabel: facet.label,
          facetPosition: facetPosition + 1,
          valueId: value,
          valueLabel: facet.values[valuePosition]?.label ?? value,
          valuePosition: valuePosition + 1,
        });
      }
      toggleFacet(name, value);
    },
    [data.facets, state.facets, snapshot, toggleFacet],
  );

  const onInputChange = useCallback(
    (v: string) => {
      setTyped(v);
      previewQuery(v);
    },
    [previewQuery],
  );

  // While typing, prefer live preview suggestions; otherwise the main widget's.
  const suggestions =
    typed && typed !== state.keyphrase && preview.suggestions.length
      ? preview.suggestions
      : (data.suggestions ?? []);

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      {data.source === 'mock' && (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
          Demo mode: showing mock data. Set the <code>SITECORE_SEARCH_*</code> variables
          (see <code>.env.example</code>) to connect to Sitecore Search.
        </p>
      )}

      <SearchBox
        value={state.keyphrase}
        suggestions={suggestions}
        onCommit={setKeyphrase}
        onSuggestionSelect={onSuggestionSelect}
        onInputChange={onInputChange}
        previewItems={typed && typed !== state.keyphrase ? preview.items : []}
        onPreviewItemSelect={onPreviewItemSelect}
      />

      <div className="mt-6 flex flex-col gap-6 md:flex-row">
        <aside className="w-full shrink-0 space-y-6 md:w-60">
          {settings.geoEnabled && (
            <GeoFilterControl value={state.geo} onChange={setGeo} />
          )}
          <SearchFacets
            facets={data.facets}
            selected={state.facets}
            onToggle={onFacetToggle}
          />
        </aside>

        <section className="flex-1" aria-busy={isPending}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-4">
            <span aria-live="polite" className="text-sm text-sc-muted">
              Showing {data.items.length} of {data.total}
            </span>
            <div className="flex items-center gap-4">
              <LocaleSwitch value={state.locale} onChange={setLocale} />
              <SearchSort choices={data.sortChoices} value={state.sort} onChange={setSort} />
            </div>
          </div>

          <ActiveFilters
            state={state}
            facets={data.facets}
            onRemoveFacet={toggleFacet}
            onClearGeo={() => setGeo(undefined)}
            onClearAll={clearAll}
          />

          <SearchResults
            loading={isPending}
            error={initialError ?? null}
            items={data.items}
            keyphrase={state.keyphrase}
            onResultClick={onResultClick}
          />

          <SearchPagination
            page={state.page}
            pageSize={data.pageSize}
            total={data.total}
            onPageChange={setPage}
          />
        </section>
      </div>
    </div>
  );
}
