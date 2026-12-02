'use client';

type Props = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
};

export function SearchPagination({
  page,
  pageSize,
  total,
  onPageChange,
}: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  const btn =
    'rounded-md border border-sc-border bg-sc-panel px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 hover:bg-slate-50';

  return (
    <nav
      aria-label="Search results pagination"
      className="mt-6 flex items-center justify-between"
    >
      <button
        className={btn}
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        ← Previous
      </button>
      <span className="text-sm text-sc-muted">
        Page {page} of {totalPages}
      </span>
      <button
        className={btn}
        aria-label="Next page"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next →
      </button>
    </nav>
  );
}