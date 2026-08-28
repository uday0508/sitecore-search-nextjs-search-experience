import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SearchFacets from '../../components/search/SearchFacets';

const facets = [
  {
    name: 'category',
    label: 'Category',
    values: [
      { id: 'guides', label: 'Guides', count: 5 },
      { id: 'blog', label: 'Blog', count: 3 },
    ],
  },
];

describe('SearchFacets', () => {
  it('renders nothing when there are no facets', () => {
    const { container } = render(<SearchFacets facets={[]} selectedFacets={{}} onToggle={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders facet labels, values, and counts', () => {
    render(<SearchFacets facets={facets} selectedFacets={{}} onToggle={vi.fn()} />);

    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByText(/Guides/)).toBeInTheDocument();
    expect(screen.getByText(/\(5\)/)).toBeInTheDocument();
  });

  it('reflects selected facet values as checked', () => {
    render(<SearchFacets facets={facets} selectedFacets={{ category: ['guides'] }} onToggle={vi.fn()} />);

    expect(screen.getByRole('checkbox', { name: /Guides/ })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Blog/ })).not.toBeChecked();
  });

  it('calls onToggle with the facet name and value id when clicked', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(<SearchFacets facets={facets} selectedFacets={{}} onToggle={onToggle} />);

    await user.click(screen.getByRole('checkbox', { name: /Guides/ }));

    expect(onToggle).toHaveBeenCalledWith('category', 'guides');
  });
});
