import { NextRequest, NextResponse } from 'next/server';
import { parseSearchParams } from '@/lib/sitecore-search/url';
import { previewSearch } from '@/lib/sitecore-search/search';
import { requestContextFrom } from '@/lib/server/request-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** POC: preview search (type-ahead) — suggestions + top hits for a keyphrase. */
export async function GET(req: NextRequest) {
  const { keyphrase, locale } = parseSearchParams(req.nextUrl.searchParams);
  if (keyphrase.length > 200) {
    return NextResponse.json({ error: 'Keyphrase too long' }, { status: 400 });
  }
  try {
    const result = await previewSearch(keyphrase, locale, requestContextFrom(req.cookies));
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[api/preview] Sitecore Search request failed', err);
    return NextResponse.json({ items: [], suggestions: [], total: 0, error: 'unavailable' }, { status: 502 });
  }
}
