import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">
        Sitecore Search — Next.js reference
      </h1>
      <p className="mt-3 text-sc-muted">
        A production-grade Sitecore Search experience on Next.js App Router.
      </p>
      <Link
        href="/search?q=sitecore"
        className="mt-6 inline-block rounded-md bg-sc-accent px-4 py-2 text-white hover:opacity-90"
      >
        Go to search →
      </Link>
    </main>
  );
}