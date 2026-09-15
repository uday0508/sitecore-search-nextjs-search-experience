import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SearchFacets } from '../../components/search/SearchFacets';
import type { Facet } from '../../lib/sitecore-search/types';

const facets: Facet[] = [
  {
    name: 'type',
    label: 'Content type',
    values: [
      { value: 'doc', label: 'Documentation', count: 4 },
      { value: 'blog', label: 'Blog', count: 2 },
    ],
  },
];

describe('SearchFacets', () => {
  it('renders nothing when facets are empty', () => {
    const { container } = render(
      <SearchFacets facets={[]} selected={{}} onToggle={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders facet groups and values', () => {
    render(
      <SearchFacets facets={facets} selected={{}} onToggle={() => {}} />,
    );
    expect(screen.getByText('Content type')).toBeInTheDocument();
    expect(screen.getByText(/Documentation/)).toBeInTheDocument();
    expect(screen.getByText(/Blog/)).toBeInTheDocument();
  });

  it('marks selected values as checked', () => {
    render(
      <SearchFacets
        facets={facets}
        selected={{ type: ['doc'] }}
        onToggle={() => {}}
      />,
    );
    const checkboxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(checkboxes[0].checked).toBe(true);
    expect(checkboxes[1].checked).toBe(false);
  });

  it('calls onToggle with facet name and value', () => {
    const onToggle = vi.fn();
    render(
      <SearchFacets facets={facets} selected={{}} onToggle={onToggle} />,
    );
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    expect(onToggle).toHaveBeenCalledWith('type', 'doc');
  });
});