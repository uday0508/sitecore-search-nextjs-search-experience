import type { SearchState, Locale } from './types';
import { SEARCH_DEFAULTS } from './types';

export { SEARCH_DEFAULTS };

export const DEFAULT_LOCALE: Locale = { language: 'en', country: 'US' };

function parseLocale(raw: string | null): Locale {
  if (!raw) return DEFAULT_LOCALE;
  const [language, country] = raw.split('-');
  return {
    language: (language || DEFAULT_LOCALE.language).toLowerCase(),
    country: (country || DEFAULT_LOCALE.country).toUpperCase(),
  };
}

export function parseSearchParams(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): SearchState {
  const params =
    input instanceof URLSearchParams
      ? input
      : (() => {
          const p = new URLSearchParams();
          for (const [key, value] of Object.entries(input)) {
            if (Array.isArray(value)) value.forEach((v) => p.append(key, v));
            else if (value != null) p.set(key, value);
          }
          return p;
        })();

  const facets: Record<string, string[]> = {};
  params.forEach((value, key) => {
    if (key.startsWith('f.')) {
      const name = key.slice(2);
      (facets[name] ??= []).push(value);
    }
  });

  const pageSizeRaw = Number(params.get('size'));
  const pageRaw = Number(params.get('page'));

  return {
    keyphrase: params.get('q') ?? SEARCH_DEFAULTS.keyphrase,
    page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : SEARCH_DEFAULTS.page,
    pageSize:
      Number.isFinite(pageSizeRaw) && pageSizeRaw > 0
        ? pageSizeRaw
        : SEARCH_DEFAULTS.pageSize,
    sort: params.get('sort') ?? undefined,
    facets,
    locale: parseLocale(params.get('lang')),
  };
}

export function serializeSearchState(state: SearchState): string {
  const params = new URLSearchParams();
  if (state.keyphrase) params.set('q', state.keyphrase);
  if (state.page > 1) params.set('page', String(state.page));
  if (state.pageSize !== SEARCH_DEFAULTS.pageSize)
    params.set('size', String(state.pageSize));
  if (state.sort) params.set('sort', state.sort);

  const { language, country } = state.locale;
  if (
    language.toLowerCase() !== DEFAULT_LOCALE.language.toLowerCase() ||
    country.toUpperCase() !== DEFAULT_LOCALE.country.toUpperCase()
  ) {
    params.set('lang', `${language.toLowerCase()}-${country.toUpperCase()}`);
  }

  for (const [name, values] of Object.entries(state.facets)) {
    for (const v of values) params.append(`f.${name}`, v);
  }
  return params.toString();
}

export function isSameState(a: SearchState, b: SearchState): boolean {
  return serializeSearchState(a) === serializeSearchState(b);
}