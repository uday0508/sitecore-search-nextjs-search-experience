"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { executeSearch } from "../../lib/sitecore-search/query";
import {
  trackFacetClick,
  trackResultClick,
  trackWidgetView
} from "../../lib/sitecore-search/events";
import type {
  SearchFacet,
  SearchRequestOptions,
  SearchResult
} from "../../lib/sitecore-search/types";

const PAGE_SIZE = Number(
  process.env.NEXT_PUBLIC_SITECORE_SEARCH_PAGE_SIZE ?? "10"
);

const WIDGET_ID =
  process.env.NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID ?? "";

interface SearchState {
  results: SearchResult[];
  facets: SearchFacet[];
  total: number;
  offset: number;
  limit: number;
}

const emptyState: SearchState = {
  results: [],
  facets: [],
  total: 0,
  offset: 0,
  limit: PAGE_SIZE
};

export function SearchExperience() {
  const [keyword, setKeyword] = useState("");
  const [submittedKeyword, setSubmittedKeyword] = useState("");
  const [state, setState] = useState<SearchState>(emptyState);
  const [facetFilters, setFacetFilters] = useState<
    Record<string, string[]>
  >({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchOptions = useMemo<SearchRequestOptions>(
    () => ({
      keyword: submittedKeyword,
      offset: state.offset,
      limit: PAGE_SIZE,
      facetFilters
    }),
    [submittedKeyword, state.offset, facetFilters]
  );

  const loadResults = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await executeSearch(searchOptions);
      setState(response);

      if (WIDGET_ID) {
        await trackWidgetView(
          response.results,
          WIDGET_ID,
          submittedKeyword,
          response.total
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Sitecore Search results."
      );
    } finally {
      setLoading(false);
    }
  }, [searchOptions, submittedKeyword]);

  useEffect(() => {
    void loadResults();
  }, [loadResults]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState((current) => ({ ...current, offset: 0 }));
    setSubmittedKeyword(keyword.trim());
  }

  function toggleFacet(facet: SearchFacet, value: string) {
    const current = facetFilters[facet.name] ?? [];
    const selected = current.includes(value);

    const nextValues = selected
      ? current.filter((item) => item !== value)
      : [...current, value];

    setState((currentState) => ({ ...currentState, offset: 0 }));
    setFacetFilters((currentFilters) => ({
      ...currentFilters,
      ...(nextValues.length > 0
        ? { [facet.name]: nextValues }
        : Object.fromEntries(
            Object.entries(currentFilters).filter(
              ([name]) => name !== facet.name
            )
          ))
    }));

    if (WIDGET_ID) {
      void trackFacetClick(
        facet,
        value,
        WIDGET_ID,
        {
          keyword: submittedKeyword,
          numResults: state.results.length,
          totalResults: state.total,
          numRequested: PAGE_SIZE
        }
      );
    }
  }

  function goToPage(nextOffset: number) {
    if (nextOffset < 0 || nextOffset >= state.total) return;
    setState((current) => ({ ...current, offset: nextOffset }));
  }

  return (
    <section className="searchShell" aria-label="Sitecore Search">
      <header>
        <p className="eyebrow">Sitecore Search</p>
        <h1>Search experience</h1>
        <p>
          Search content, refine it with facets, and track Search interactions.
        </p>
      </header>

      <form className="searchBar" onSubmit={submit}>
        <input
          className="searchInput"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Search..."
          aria-label="Search"
        />
        <button className="searchButton" type="submit">
          Search
        </button>
      </form>

      {error && (
        <div className="status error" role="alert">
          {error}
        </div>
      )}

      <div className="searchLayout">
        <aside className="sidebar" aria-label="Search filters">
          <h2>Filters</h2>

          {state.facets.length === 0 && (
            <p className="resultMeta">
              No facets were returned by the configured Search widget.
            </p>
          )}

          {state.facets.map((facet) => (
            <div className="facet" key={facet.name}>
              <strong>{facet.label ?? facet.name}</strong>

              {facet.value.map((value) => {
                const selected =
                  facetFilters[facet.name]?.includes(value.text) ?? false;

                return (
                  <button
                    className="facetValue"
                    key={value.id ?? value.text}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleFacet(facet, value.text)}
                  >
                    <span>{value.text}</span>
                    <span>{value.count}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <section>
          <div className="resultsHeader">
            <div>
              <strong>{state.total}</strong>{" "}
              {submittedKeyword
                ? `results for "${submittedKeyword}"`
                : "results"}
            </div>
          </div>

          {loading ? (
            <div className="status">Loading…</div>
          ) : state.results.length === 0 ? (
            <div className="status">No results found.</div>
          ) : (
            <div className="results">
              {state.results.map((result, index) => (
                <article className="resultCard" key={result.id}>
                  <h3>
                    {result.url ? (
                      <a
                        href={result.url}
                        onClick={() => {
                          if (!WIDGET_ID) return;

                          void trackResultClick(
                            result,
                            WIDGET_ID,
                            state.offset + index + 1,
                            {
                              keyword: submittedKeyword,
                              numResults: state.results.length,
                              totalResults: state.total,
                              numRequested: PAGE_SIZE
                            }
                          );
                        }}
                      >
                        {result.title}
                      </a>
                    ) : (
                      result.title
                    )}
                  </h3>

                  {result.description && <p>{result.description}</p>}

                  <div className="resultMeta">
                    {result.type ?? "content"}
                  </div>
                </article>
              ))}
            </div>
          )}

          <nav className="pagination" aria-label="Search pagination">
            <button
              className="button"
              type="button"
              disabled={state.offset === 0 || loading}
              onClick={() => goToPage(state.offset - PAGE_SIZE)}
            >
              Previous
            </button>

            <span>
              {state.total === 0
                ? "0"
                : `${Math.floor(state.offset / PAGE_SIZE) + 1} / ${Math.ceil(
                    state.total / PAGE_SIZE
                  )}`}
            </span>

            <button
              className="button"
              type="button"
              disabled={
                state.offset + PAGE_SIZE >= state.total || loading
              }
              onClick={() => goToPage(state.offset + PAGE_SIZE)}
            >
              Next
            </button>
          </nav>
        </section>
      </div>
    </section>
  );
}
