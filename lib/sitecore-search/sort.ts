/**
 * Sort tokens.
 *
 * Sitecore Search sort options are configured by an admin and referenced by
 * name; direction is a separate `order` field (`asc` | `desc`). The UI and URL
 * carry both as a single token: `<name>:<order>`, e.g. `title:desc`.
 */
export type SortOrder = 'asc' | 'desc';

export type ParsedSort = { name: string; order: SortOrder };

export function encodeSort(name: string, order: SortOrder = 'asc'): string {
  return `${name}:${order}`;
}

export function parseSort(token: string | undefined | null): ParsedSort | undefined {
  if (!token) return undefined;
  const trimmed = token.trim();
  if (!trimmed) return undefined;

  // Legacy `name__desc` tokens from v0.1 URLs keep working.
  const legacy = trimmed.match(/^(.+)__(asc|desc)$/);
  if (legacy) return { name: legacy[1], order: legacy[2] as SortOrder };

  const idx = trimmed.lastIndexOf(':');
  if (idx > 0) {
    const name = trimmed.slice(0, idx);
    const order = trimmed.slice(idx + 1);
    if (order === 'asc' || order === 'desc') return { name, order };
  }
  return { name: trimmed, order: 'asc' };
}
