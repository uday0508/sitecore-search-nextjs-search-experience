export function SearchSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="mx-auto max-w-5xl animate-pulse space-y-4 px-6 py-8"
    >
      <div className="h-10 rounded-md bg-slate-200" />
      <div className="h-5 w-2/3 rounded bg-slate-200" />
      <div className="h-5 w-1/2 rounded bg-slate-200" />
      <div className="h-5 w-1/3 rounded bg-slate-200" />
    </div>
  );
}