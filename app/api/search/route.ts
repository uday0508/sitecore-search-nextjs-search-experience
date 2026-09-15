import { NextRequest, NextResponse } from 'next/server';
import { parseSearchParams } from '@/lib/sitecore-search/url';
import { searchExperience } from '@/lib/sitecore-search/search';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const state = parseSearchParams(req.nextUrl.searchParams);
    const result = await searchExperience(state);

    return NextResponse.json(result, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Search failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}