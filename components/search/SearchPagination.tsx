'use client';

export interface SearchPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** Returns a compact page list with `null` gaps rendered as an ellipsis. */
function buildPageList(page: number, totalPages: number): (number | null)[] {
  const pages = new Set<number>([1, totalPages, page, page - 1, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const result: (number | null)[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (prev && p - prev > 1) result.push(null);
    result.push(p);
    prev = p;
  }
  return result;
}

export default function SearchPagination({ page, totalPages, onPageChange }: SearchPaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const pageList = buildPageList(page, totalPages);

  return (
    <nav className="search-pagination" aria-label="Search results pages">
      <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label="Previous page">
        ‹
      </button>
      {pageList.map((p, i) =>
        p === null ? (
          <span key={`gap-${i}`}>…</span>
        ) : (
          <button
            key={p}
            type="button"
            aria-current={p === page}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        ›
      </button>
    </nav>
  );
}
