'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchSearchResults } from '@/lib/sitecore-search/search';
import {
  SearchRequestSnapshot,
  trackFacetClick,
  trackResultClick,
  trackSearchPageView,
  trackSuggestionClick,
} from '@/lib/sitecore-search/events';
import { getSitecoreSearchConfig, isSitecoreSearchConfigured } from '@/lib/sitecore-search/client';
import {
  SearchExperienceResult,
  SearchResultItem,
  SelectedFacets,
  SortChoice,
  defaultQueryParams,
  emptyResult,
} from '@/lib/sitecore-search/types';
import SearchBox from './SearchBox';
import SearchFacets from './SearchFacets';
import SearchSort from './SearchSort';
import SearchPagination from './SearchPagination';
import SearchResults from './SearchResults';

type Status = 'idle' | 'loading' | 'success' | 'empty' | 'error';

const DEFAULT_PAGE_SIZE = 12;

/**
 * Owns all search UI state (keyphrase, page, facets, sort) and coordinates
 * the child components. This is the one component that knows about the
 * `lib/sitecore-search` data layer — every child below it is a plain,
 * presentational component driven entirely by props.
 */
export default function SearchExperience() {
  const configured = isSitecoreSearchConfigured();
  const pageSize = configured ? getSitecoreSearchConfig().pageSize : DEFAULT_PAGE_SIZE;
  const widgetId = configured ? getSitecoreSearchConfig().widgetId : 'demo-widget';
  const entityType = configured ? getSitecoreSearchConfig().entity : 'content';
  const suggestionBlockName = configured ? getSitecoreSearchConfig().suggestionBlockName : 'demo-suggestions';

  const [params, setParams] = useState(() => defaultQueryParams(pageSize));
  const [result, setResult] = useState<SearchExperienceResult>(emptyResult());
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  useEffect(() => {
    trackSearchPageView();
  }, []);

  const runSearch = useCallback(async (nextParams: typeof params) => {
    setStatus('loading');
    setErrorMessage(undefined);
    try {
      const data = await fetchSearchResults(nextParams);
      setResult(data);
      setStatus(data.items.length === 0 ? 'empty' : 'success');
    } catch (error) {
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Unknown error');
    }
  }, []);

  useEffect(() => {
    runSearch(params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(result.totalItems / params.itemsPerPage)),
    [result.totalItems, params.itemsPerPage],
  );

  const requestSnapshot: SearchRequestSnapshot = {
    keyphrase: params.keyphrase.trim() || undefined,
    pageNumber: params.page,
    pageSize: params.itemsPerPage,
    totalResults: result.totalItems,
  };

  function handleKeyphraseChange(keyphrase: string) {
    setParams((prev) => ({ ...prev, keyphrase, page: 1 }));
  }

  function handleSuggestionSelect(keyphrase: string) {
    const valuePosition = result.suggestions.findIndex((s) => s.keyphrase === keyphrase);
    trackSuggestionClick({
      widgetId,
      suggestionBlockName,
      keyphrase,
      valuePosition: valuePosition >= 0 ? valuePosition : 0,
      request: requestSnapshot,
    });
    setParams((prev) => ({ ...prev, keyphrase, page: 1 }));
  }

  function handleFacetToggle(facetName: string, valueId: string) {
    const facetPosition = result.facets.findIndex((f) => f.name === facetName);
    const facet = facetPosition >= 0 ? result.facets[facetPosition] : undefined;
    const valuePosition = facet?.values.findIndex((v) => v.id === valueId) ?? -1;
    const facetValueLabel = facet?.values[valuePosition]?.label ?? valueId;

    setParams((prev) => {
      const current: SelectedFacets = { ...prev.selectedFacets };
      const values = new Set(current[facetName] ?? []);
      values.has(valueId) ? values.delete(valueId) : values.add(valueId);
      current[facetName] = [...values];
      if (current[facetName].length === 0) delete current[facetName];
      return { ...prev, selectedFacets: current, page: 1 };
    });

    trackFacetClick({
      widgetId,
      facetName,
      facetValueId: valueId,
      facetValueLabel,
      facetPosition: Math.max(facetPosition, 0),
      valuePosition: Math.max(valuePosition, 0),
      request: requestSnapshot,
    });
  }

  function handleSortChange(choice: SortChoice | undefined) {
    setParams((prev) => ({ ...prev, sortName: choice?.name, sortOrder: choice?.order, page: 1 }));
  }

  function handlePageChange(page: number) {
    setParams((prev) => ({ ...prev, page }));
  }

  function handleResultClick(item: SearchResultItem, index: number) {
    trackResultClick({
      widgetId,
      entityId: item.id,
      entityType,
      itemPosition: (params.page - 1) * params.itemsPerPage + index + 1,
      request: requestSnapshot,
    });
  }

  return (
    <div>
      <SearchBox
        value={params.keyphrase}
        suggestions={result.suggestions}
        onChange={handleKeyphraseChange}
        onSubmit={handleKeyphraseChange}
        onSuggestionSelect={handleSuggestionSelect}
      />

      <div className="search-toolbar">
        <span>{status === 'success' || status === 'empty' ? `${result.totalItems} results` : '\u00A0'}</span>
        <SearchSort
          sortChoices={result.sortChoices}
          value={params.sortName ? { name: params.sortName, order: params.sortOrder ?? 'asc' } : undefined}
          onChange={handleSortChange}
        />
      </div>

      <div className="search-layout">
        <SearchFacets facets={result.facets} selectedFacets={params.selectedFacets} onToggle={handleFacetToggle} />

        <div>
          <SearchResults
            status={status}
            items={result.items}
            errorMessage={errorMessage}
            onResultClick={handleResultClick}
          />
          <SearchPagination page={params.page} totalPages={totalPages} onPageChange={handlePageChange} />
        </div>
      </div>
    </div>
  );
}
