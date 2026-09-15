import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SearchBox } from '../../components/search/SearchBox';

describe('SearchBox', () => {
  it('renders the current value', () => {
    render(
      <SearchBox
        value="sitecore"
        suggestions={[]}
        onCommit={() => {}}
        onSuggestionSelect={() => {}}
      />,
    );
    expect(screen.getByRole('searchbox')).toHaveValue('sitecore');
  });

  it('exposes the ARIA combobox pattern', () => {
    render(
      <SearchBox
        value=""
        suggestions={[{ text: 'sitecore search' }]}
        onCommit={() => {}}
        onSuggestionSelect={() => {}}
      />,
    );
    const combobox = screen.getByRole('combobox');
    expect(combobox).toHaveAttribute('aria-haspopup', 'listbox');
  });

  it('shows suggestions when focused', () => {
    render(
      <SearchBox
        value="site"
        suggestions={[
          { text: 'sitecore search' },
          { text: 'sitecoreai' },
        ]}
        onCommit={() => {}}
        onSuggestionSelect={() => {}}
      />,
    );
    fireEvent.focus(screen.getByRole('searchbox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  it('calls onSuggestionSelect when an option is clicked', () => {
    const onSelect = vi.fn();
    render(
      <SearchBox
        value="site"
        suggestions={[{ text: 'sitecore search' }]}
        onCommit={() => {}}
        onSuggestionSelect={onSelect}
      />,
    );
    fireEvent.focus(screen.getByRole('searchbox'));
    fireEvent.mouseDown(screen.getByRole('option'));
    expect(onSelect).toHaveBeenCalledWith({ text: 'sitecore search' });
  });

  it('debounces onCommit after typing', async () => {
    vi.useFakeTimers();
    const onCommit = vi.fn();
    render(
      <SearchBox
        value=""
        suggestions={[]}
        onCommit={onCommit}
        onSuggestionSelect={() => {}}
      />,
    );
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'sitecore' },
    });
    expect(onCommit).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(onCommit).toHaveBeenCalledWith('sitecore');
    vi.useRealTimers();
  });
});