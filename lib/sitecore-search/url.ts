import type { GeoState, SearchState, Locale } from './types';
import { SEARCH_DEFAULTS } from './types';

export { SEARCH_DEFAULTS };

export const DEFAULT_LOCALE: Locale = { language: 'en', country: 'US' };
export const MAX_PAGE_SIZE = 100;

type ParamsInput =
  | URLSearchParams
  | { get(name: string): string | null; forEach(cb: (value: string, key: string) => void): void }
  | Record<string, string | string[] | undefined>;

function parseLocale(raw: string | null): Locale {
  if (!raw) return DEFAULT_LOCALE;
  const [language, country] = raw.split('-');
  return {
    language: (language || DEFAULT_LOCALE.language).toLowerCase(),
    country: (country || DEFAULT_LOCALE.country).toUpperCase(),
  };
}

function parseGeo(near: string | null, radius: string | null): GeoState | undefined {
  if (!near) return undefined;
  const [latRaw, lonRaw] = near.split(',');
  const lat = Number(latRaw);
  const lon = Number(lonRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return undefined;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return undefined;
  const r = Number(radius);
  return { lat, lon, radiusKm: Number.isFinite(r) && r > 0 ? r : 25 };
}

function toAccessor(input: ParamsInput) {
  if (typeof (input as URLSearchParams).get === 'function') {
    return input as Exclude<ParamsInput, Record<string, string | string[] | undefined>>;
  }
  const p = new URLSearchParams();
  for (const [key, value] of Object.entries(input as Record<string, string | string[] | undefined>)) {
    if (Array.isArray(value)) value.forEach((v) => p.append(key, v));
    else if (value != null) p.set(key, value);
  }
  return p;
}

export function parseSearchParams(input: ParamsInput): SearchState {
  const params = toAccessor(input);

  const facets: Record<string, string[]> = {};
  params.forEach((value, key) => {
    if (key.startsWith('f.') && value) {
      const name = key.slice(2);
      const list = (facets[name] ??= []);
      if (!list.includes(value)) list.push(value);
    }
  });

  const pageSizeRaw = Number(params.get('size'));
  const pageRaw = Number(params.get('page'));

  return {
    keyphrase: params.get('q') ?? SEARCH_DEFAULTS.keyphrase,
    page:
      Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : SEARCH_DEFAULTS.page,
    pageSize:
      Number.isInteger(pageSizeRaw) && pageSizeRaw > 0
        ? Math.min(pageSizeRaw, MAX_PAGE_SIZE)
        : SEARCH_DEFAULTS.pageSize,
    sort: params.get('sort') || undefined,
    facets,
    locale: parseLocale(params.get('lang')),
    geo: parseGeo(params.get('near'), params.get('radius')),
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

  if (state.geo) {
    params.set('near', `${state.geo.lat.toFixed(4)},${state.geo.lon.toFixed(4)}`);
    params.set('radius', String(state.geo.radiusKm));
  }
  return params.toString();
}

export function isSameState(a: SearchState, b: SearchState): boolean {
  return serializeSearchState(a) === serializeSearchState(b);
}
