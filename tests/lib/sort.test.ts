import { describe, it, expect } from 'vitest';
import { encodeSort, parseSort } from '../../lib/sitecore-search/sort';

describe('sort tokens', () => {
  it('round-trips name + order', () => {
    expect(parseSort(encodeSort('title', 'desc'))).toEqual({ name: 'title', order: 'desc' });
  });
  it('defaults to asc when no order is given', () => {
    expect(parseSort('featured')).toEqual({ name: 'featured', order: 'asc' });
  });
  it('accepts legacy v0.1 "__desc" tokens', () => {
    expect(parseSort('title__desc')).toEqual({ name: 'title', order: 'desc' });
  });
  it('keeps colons inside sort option names', () => {
    expect(parseSort('a:b:desc')).toEqual({ name: 'a:b', order: 'desc' });
  });
  it('returns undefined for empty input', () => {
    expect(parseSort('')).toBeUndefined();
    expect(parseSort(undefined)).toBeUndefined();
  });
});
