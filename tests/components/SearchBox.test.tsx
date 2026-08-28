import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SearchBox from '../../components/search/SearchBox';

describe('SearchBox', () => {
  it('calls onChange (debounced) as the user types', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <SearchBox value="" suggestions={[]} onChange={onChange} onSubmit={vi.fn()} onSuggestionSelect={vi.fn()} />,
    );

    await user.type(screen.getByPlaceholderText('Search…'), 'shoes');

    await waitFor(() => expect(onChange).toHaveBeenCalledWith('shoes'), { timeout: 1000 });
  });

  it('calls onSubmit with the current draft on form submit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <SearchBox value="" suggestions={[]} onChange={vi.fn()} onSubmit={onSubmit} onSuggestionSelect={vi.fn()} />,
    );

    const input = screen.getByPlaceholderText('Search…');
    await user.type(input, 'shoes{enter}');

    expect(onSubmit).toHaveBeenCalledWith('shoes');
  });

  it('renders suggestions and calls onSuggestionSelect when one is clicked', async () => {
    const user = userEvent.setup();
    const onSuggestionSelect = vi.fn();

    render(
      <SearchBox
        value=""
        suggestions={[{ keyphrase: 'shoes' }, { keyphrase: 'shoelaces' }]}
        onChange={vi.fn()}
        onSubmit={vi.fn()}
        onSuggestionSelect={onSuggestionSelect}
      />,
    );

    await user.click(screen.getByPlaceholderText('Search…'));
    const suggestion = await screen.findByText('shoelaces');
    await user.click(suggestion);

    expect(onSuggestionSelect).toHaveBeenCalledWith('shoelaces');
  });
});
