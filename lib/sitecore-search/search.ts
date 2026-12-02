/**
 * Server-side Sitecore Search access (Route Handlers and Server Components).
 *
 * Uses the Cloud SDK *server* modules. The SDK must be initialized before
 * `getWidgetData` is called (otherwise it throws IE-0018/IE-0019). Its
 * settings are process-wide and identical for every request, so we initialize
 * once and reuse the promise. Server cookies are not enabled here: the browser
 * SDK owns the `sc_cid` cookie (after consent) and we forward its value as the
 * search `user.uuid` so results can be personalized.
 */
import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { getSearchConfig, type SitecoreSearchConfig } from './client';
import { getMockPreview, getMockResult, type PreviewResult } from './mock-data';
import { buildPreviewRequest, buildSearchRequest } from './request';
import { mapContentItem, mapSearchResponse, pickWidget } from './response';
import type { SearchExperienceResult, SearchState } from './types';

/** Cloud SDK 0.6+ browser-id cookie name (was `sc_{contextId}` before 0.6). */
export const BROWSER_ID_COOKIE = 'sc_cid';

export type RequestContext = {
  /** Value of the `sc_cid` cookie, if the visitor has one. */
  browserId?: string;
  /** Absolute page URL, sent as context.page.uri. */
  pageUri?: string;
};

export class SearchUnavailableError extends Error {
  constructor(message = 'Sitecore Search returned no response') {
    super(message);
    this.name = 'SearchUnavailableError';
  }
}

/** getWidgetData resolves `null` on network/parse errors instead of throwing. */
function assertResponse<T extends { widgets?: unknown }>(raw: T | null): T {
  if (!raw) throw new SearchUnavailableError();
  // Error payloads (bad widget id, auth, …) come back without `widgets`.
  if (!Array.isArray(raw.widgets)) {
    throw new SearchUnavailableError(
      `Sitecore Search returned an error response: ${JSON.stringify(raw).slice(0, 300)}`,
    );
  }
  return raw;
}

let sdkReady: Promise<void> | null = null;

async function ensureCloudSdk(cfg: SitecoreSearchConfig): Promise<void> {
  if (!sdkReady) {
    sdkReady = (async () => {
      const { CloudSDK } = await import('@sitecore-cloudsdk/core/server');
      // Side-effect imports register `.addEvents()` / `.addSearch()`.
      await import('@sitecore-cloudsdk/events/server');
      await import('@sitecore-cloudsdk/search/server');

      // The request/response objects are only used for server-set cookies,
      // which are disabled here, so placeholders are sufficient.
      await CloudSDK(new NextRequest('http://localhost/'), new NextResponse(), {
        sitecoreEdgeContextId: cfg.edgeContextId,
        siteName: cfg.siteName,
        enableServerCookie: false,
        ...(cfg.edgeUrl ? { sitecoreEdgeUrl: cfg.edgeUrl } : {}),
        timeout: 5000,
      })
        .addEvents()
        .addSearch()
        .initialize();
    })().catch((err) => {
      sdkReady = null; // allow a retry on the next request
      throw err;
    });
  }
  return sdkReady;
}

async function buildContext(state: Pick<SearchState, 'locale'>, ctx: RequestContext) {
  const { Context } = await import('@sitecore-cloudsdk/search/server');
  return new Context({
    locale: { language: state.locale.language, country: state.locale.country },
    ...(ctx.browserId ? { user: { uuid: ctx.browserId } } : {}),
    ...(ctx.pageUri ? { page: { uri: ctx.pageUri } } : {}),
  });
}

export async function searchExperience(
  state: SearchState,
  ctx: RequestContext = {},
): Promise<SearchExperienceResult> {
  const cfg = getSearchConfig();
  if (!cfg.enabled) return getMockResult(state);

  await ensureCloudSdk(cfg);
  const { SearchWidgetItem, WidgetRequestData, GeoFilter, getWidgetData } =
    await import('@sitecore-cloudsdk/search/server');

  const plan = buildSearchRequest(state, {
    suggestionBlock: cfg.suggestionBlock,
    geoAttribute: cfg.geoAttribute,
  });

  if (plan.geo) {
    plan.options.filter = new GeoFilter(plan.geo.attribute, {
      location: { latitude: plan.geo.lat, longitude: plan.geo.lon },
      distance: `${plan.geo.radiusKm}km`,
    });
  }

  const widget = new SearchWidgetItem(cfg.entity, cfg.widgetId, plan.options);
  const raw = assertResponse(
    await getWidgetData(new WidgetRequestData([widget]), await buildContext(state, ctx)),
  );

  return mapSearchResponse(raw, state, cfg.widgetId);
}

/** POC: preview search for the type-ahead panel (suggestions + top hits). */
export async function previewSearch(
  keyphrase: string,
  locale: SearchState['locale'],
  ctx: RequestContext = {},
): Promise<PreviewResult> {
  const cfg = getSearchConfig();
  if (!keyphrase.trim()) return { items: [], suggestions: [], total: 0, source: cfg.enabled ? 'sitecore' : 'mock' };
  if (!cfg.enabled) return getMockPreview(keyphrase);

  await ensureCloudSdk(cfg);
  const { SearchWidgetItem, WidgetRequestData, getWidgetData } = await import(
    '@sitecore-cloudsdk/search/server'
  );

  const widget = new SearchWidgetItem(
    cfg.entity,
    cfg.previewWidgetId,
    buildPreviewRequest(keyphrase, { suggestionBlock: cfg.suggestionBlock }),
  );
  const raw = assertResponse(
    await getWidgetData(new WidgetRequestData([widget]), await buildContext({ locale }, ctx)),
  );

  const w = pickWidget(raw, cfg.previewWidgetId);
  return {
    items: (w.content ?? []).map((c, i) => mapContentItem(c, i, w.entity ?? cfg.entity)),
    suggestions: Object.values(w.suggestion ?? {}).flat(),
    total: w.total_item ?? 0,
    source: 'sitecore',
  };
}

/** Test hook: reset the cached SDK initialization. */
export function __resetCloudSdkForTests() {
  sdkReady = null;
}
