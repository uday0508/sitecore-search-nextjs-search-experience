import type { Metadata } from 'next';
import SearchExperience from '@/components/search/SearchExperience';

export const metadata: Metadata = {
  title: 'Search',
};

export default function SearchPage() {
  return (
    <div>
      <h1>Search</h1>
      <SearchExperience />
    </div>
  );
}
