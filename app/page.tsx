import Link from 'next/link';

export default function HomePage() {
  return (
    <div>
      <h1>Sitecore Search — Next.js Search Experience</h1>
      <p>
        A reusable App Router search experience built on the Sitecore Search Cloud SDK. See{' '}
        <Link href="/search">/search</Link> for the live demo.
      </p>
      <p>
        Without <code>.env.local</code> configured, the page runs on local demo data so you can explore the UI
        immediately — see <code>.env.example</code> and the README for how to connect a real Sitecore Search tenant.
      </p>
    </div>
  );
}
