import { NextResponse } from 'next/server';
import { getSearchConfig } from '@/lib/sitecore-search/client';

export const dynamic = 'force-dynamic';

export async function GET() {
  const cfg = getSearchConfig();
  // Only expose what the browser legitimately needs
  return NextResponse.json({
    sitecoreEdgeContextId: cfg.edgeContextId,
    siteName: cfg.siteName,
    enabled: cfg.enabled,
  });
}