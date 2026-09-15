import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SearchPagination } from '../../components/search/SearchPagination';

describe('SearchPagination', () => {
  it('renders nothing when there is only one page', () => {
    const { container } = render(
      <SearchPagination page={1} pageSize={12} total={5} onPageChange={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders Previous / Next and page count', () => {
    render(
      <SearchPagination
        page={2}
        pageSize={12}
        total={240}
        onPageChange={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /previous/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /next/i })).toBeEnabled();
    expect(screen.getByText(/Page 2 of 20/)).toBeInTheDocument();
  });

  it('disables Previous on the first page', () => {
    render(
      <SearchPagination
        page={1}
        pageSize={12}
        total={240}
        onPageChange={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
  });

  it('disables Next on the last page', () => {
    render(
      <SearchPagination
        page={20}
        pageSize={12}
        total={240}
        onPageChange={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
  });

  it('calls onPageChange with the next page', () => {
    const onChange = vi.fn();
    render(
      <SearchPagination
        page={3}
        pageSize={12}
        total={240}
        onPageChange={onChange}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(onChange).toHaveBeenCalledWith(4);
  });
});