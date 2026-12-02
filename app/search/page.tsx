import { Suspense } from 'react';
import { cookies, headers } from 'next/headers';
import { SearchExperience } from '@/components/search/SearchExperience';
import { SearchSkeleton } from '@/components/search/SearchSkeleton';
import { parseSearchParams } from '@/lib/sitecore-search/url';
import { searchExperience } from '@/lib/sitecore-search/search';
import { getPublicSearchSettings } from '@/lib/sitecore-search/client';
import { requestContextFrom } from '@/lib/server/request-context';
import type { SearchExperienceResult } from '@/lib/sitecore-search/types';

type Props = {
  // Next.js 15+: searchParams is a Promise
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SearchPage({ searchParams }: Props) {
  const state = parseSearchParams(await searchParams);
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  const proto = h.get('x-forwarded-proto') ?? 'https';
  const pageUri = host ? `${proto}://${host}/search` : undefined;

  let initialData: SearchExperienceResult | null = null;
  let initialError: string | null = null;
  try {
    initialData = await searchExperience(state, requestContextFrom(await cookies(), pageUri));
  } catch (err) {
    console.error('[search page] initial Sitecore Search request failed', err);
    initialError = 'Search is temporarily unavailable. Please try again.';
  }

  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchExperience
        initialState={state}
        initialData={initialData}
        initialError={initialError}
        settings={getPublicSearchSettings()}
      />
    </Suspense>
  );
}
