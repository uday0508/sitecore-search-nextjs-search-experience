import { NextRequest, NextResponse } from 'next/server';
import { parseSearchParams } from '@/lib/sitecore-search/url';
import { searchExperience } from '@/lib/sitecore-search/search';
import { requestContextFrom } from '@/lib/server/request-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const state = parseSearchParams(req.nextUrl.searchParams);
  try {
    const result = await searchExperience(
      state,
      requestContextFrom(req.cookies, req.headers.get('referer') ?? undefined),
    );
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[api/search] Sitecore Search request failed', err);
    // Don't leak SDK/config details to the browser.
    return NextResponse.json(
      { error: 'Search is temporarily unavailable. Please try again.' },
      { status: 502 },
    );
  }
}
