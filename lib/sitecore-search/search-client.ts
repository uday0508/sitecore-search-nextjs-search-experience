import type { SearchExperienceResult, SearchState } from './types';
import { serializeSearchState } from './url';

export async function fetchSearch(
  state: SearchState,
  signal?: AbortSignal,
): Promise<SearchExperienceResult> {
  const qs = serializeSearchState(state);
  const res = await fetch(`/api/search${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    signal,
    headers: { accept: 'application/json' },
    cache: 'no-store',
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body?.error ?? `Search request failed: ${res.status}`);
  }

  return (await res.json()) as SearchExperienceResult;
}