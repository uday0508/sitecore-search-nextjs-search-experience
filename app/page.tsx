import Link from "next/link";

export default function HomePage() {
  return (
    <main className="container">
      <section className="hero">
        <p className="eyebrow">Sitecore Search reference implementation</p>
        <h1>Next.js App Router + Sitecore Cloud SDK</h1>
        <p>
          A small, production-oriented example showing search, facets,
          suggestions, pagination and Search event tracking.
        </p>
        <Link className="button" href="/search">
          Open search
        </Link>
      </section>
    </main>
  );
}
