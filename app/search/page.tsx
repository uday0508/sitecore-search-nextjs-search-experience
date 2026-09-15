import { Suspense } from 'react';
import { SearchExperience } from '@/components/search/SearchExperience';
import { SearchSkeleton } from '@/components/search/SearchSkeleton';
import { parseSearchParams } from '@/lib/sitecore-search/url';
import { searchExperience } from '@/lib/sitecore-search/search';

type Props = {
  searchParams: Record<string, string | string[] | undefined>;
};

export const dynamic = 'force-dynamic';

export default async function SearchPage({ searchParams }: Props) {
  const state = parseSearchParams(searchParams);
  const initialData = await searchExperience(state);

  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchExperience initialState={state} initialData={initialData} />
    </Suspense>
  );
}