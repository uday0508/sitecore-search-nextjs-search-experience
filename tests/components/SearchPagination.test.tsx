import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SearchPagination from '../../components/search/SearchPagination';

describe('SearchPagination', () => {
  it('renders nothing when there is only one page', () => {
    const { container } = render(<SearchPagination page={1} totalPages={1} onPageChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('disables the previous button on the first page and next button on the last page', () => {
    render(<SearchPagination page={1} totalPages={3} onPageChange={vi.fn()} />);
    expect(screen.getByLabelText('Previous page')).toBeDisabled();
    expect(screen.getByLabelText('Next page')).not.toBeDisabled();
  });

  it('calls onPageChange with the clicked page number', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<SearchPagination page={1} totalPages={3} onPageChange={onPageChange} />);

    await user.click(screen.getByRole('button', { name: '3' }));

    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('calls onPageChange with page + 1 when next is clicked', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<SearchPagination page={2} totalPages={5} onPageChange={onPageChange} />);

    await user.click(screen.getByLabelText('Next page'));

    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('marks the current page with aria-current', () => {
    render(<SearchPagination page={2} totalPages={5} onPageChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'true');
  });
});
