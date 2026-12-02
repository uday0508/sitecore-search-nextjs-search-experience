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
    expect(screen.getByRole('combobox', { name: /search/i })).toHaveValue('sitecore');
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
    const combobox = screen.getByRole('combobox', { name: /search/i });
    expect(combobox).toHaveAttribute('aria-haspopup', 'listbox');
    expect(combobox).toHaveAttribute('aria-controls');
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
    fireEvent.focus(screen.getByRole('combobox', { name: /search/i }));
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
    fireEvent.focus(screen.getByRole('combobox', { name: /search/i }));
    fireEvent.mouseDown(screen.getByRole('option'));
    expect(onSelect).toHaveBeenCalledWith({ text: 'sitecore search' }, 1);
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
    fireEvent.change(screen.getByRole('combobox', { name: /search/i }), {
      target: { value: 'sitecore' },
    });
    expect(onCommit).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(onCommit).toHaveBeenCalledWith('sitecore');
    vi.useRealTimers();
  });

  it('commits immediately on Enter', () => {
    const onCommit = vi.fn();
    render(
      <SearchBox value="" suggestions={[]} onCommit={onCommit} onSuggestionSelect={() => {}} />,
    );
    const input = screen.getByRole('combobox', { name: /search/i });
    fireEvent.change(input, { target: { value: 'sdk' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCommit).toHaveBeenCalledWith('sdk');
  });

  it('selects the highlighted suggestion with the keyboard', () => {
    const onSelect = vi.fn();
    render(
      <SearchBox
        value="s"
        suggestions={[{ text: 'one' }, { text: 'two' }]}
        onCommit={() => {}}
        onSuggestionSelect={onSelect}
      />,
    );
    const input = screen.getByRole('combobox', { name: /search/i });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith({ text: 'two' }, 2);
  });

  it('renders preview items after suggestions', () => {
    render(
      <SearchBox
        value=""
        suggestions={[{ text: 'one' }]}
        previewItems={[{ id: '1', entity: 'content', title: 'Top hit' }]}
        onPreviewItemSelect={() => {}}
        onCommit={() => {}}
        onSuggestionSelect={() => {}}
      />,
    );
    fireEvent.focus(screen.getByRole('combobox', { name: /search/i }));
    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(screen.getByText('Top hit')).toBeInTheDocument();
  });
});
