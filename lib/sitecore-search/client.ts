/**
 * Sitecore Search configuration, read from environment variables.
 *
 * Read this on the server only. Values without the NEXT_PUBLIC_ prefix are
 * not available in the browser, so client components receive the subset they
 * need through `getPublicSearchSettings()` (passed down as props).
 */
import type { PublicSearchSettings } from './types';

export type SitecoreSearchConfig = {
  edgeContextId: string;
  siteName: string;
  widgetId: string;
  entity: string;
  suggestionBlock: string;
  /** Optional preview-search widget (falls back to the main widget). */
  previewWidgetId: string;
  /** Optional attribute name typed "geo" in Sitecore Search (enables the near-me filter). */
  geoAttribute: string;
  /** Optional Edge URL override (e.g. for non-default regions). */
  edgeUrl?: string;
  enabled: boolean;
};

function read(name: string): string | undefined {
  const v =
    process.env[`SITECORE_SEARCH_${name}`] ??
    process.env[`NEXT_PUBLIC_SITECORE_SEARCH_${name}`];
  return v && v.trim() ? v.trim() : undefined;
}

export function getSearchConfig(): SitecoreSearchConfig {
  const edgeContextId = read('EDGE_CONTEXT_ID');
  const siteName = read('SITE_NAME');
  const widgetId = read('WIDGET_ID');
  const entity = read('ENTITY');
  const suggestionBlock = read('SUGGESTION_BLOCK') ?? 'default';
  const previewWidgetId = read('PREVIEW_WIDGET_ID') ?? widgetId ?? '';
  const geoAttribute = read('GEO_ATTRIBUTE') ?? '';
  const edgeUrl = read('EDGE_URL');

  const enabled = Boolean(edgeContextId && siteName && widgetId && entity);

  return {
    edgeContextId: edgeContextId ?? '',
    siteName: siteName ?? '',
    widgetId: widgetId ?? '',
    entity: entity ?? '',
    suggestionBlock,
    previewWidgetId,
    geoAttribute,
    edgeUrl,
    enabled,
  };
}

/** The browser-safe subset of the config. Never includes the context ID. */
export function getPublicSearchSettings(): PublicSearchSettings {
  const cfg = getSearchConfig();
  return {
    enabled: cfg.enabled,
    widgetId: cfg.widgetId || 'mock_widget',
    previewWidgetId: cfg.previewWidgetId || cfg.widgetId || 'mock_widget',
    entity: cfg.entity || 'content',
    suggestionBlock: cfg.suggestionBlock,
    // In mock mode the geo filter is always demoable.
    geoEnabled: cfg.enabled ? Boolean(cfg.geoAttribute) : true,
  };
}

export class SitecoreSearchConfigError extends Error {}

export function assertSearchConfigured(): SitecoreSearchConfig {
  const cfg = getSearchConfig();
  if (!cfg.enabled) {
    const missing = (
      [
        ['EDGE_CONTEXT_ID', cfg.edgeContextId],
        ['SITE_NAME', cfg.siteName],
        ['WIDGET_ID', cfg.widgetId],
        ['ENTITY', cfg.entity],
      ] as const
    )
      .filter(([, v]) => !v)
      .map(([k]) => k);
    throw new SitecoreSearchConfigError(
      `Sitecore Search is not configured. Missing: ${missing.join(', ')}. See .env.example.`,
    );
  }
  return cfg;
}

export const getSitecoreSearchConfig = getSearchConfig;
export const isSitecoreSearchConfigured = () => getSearchConfig().enabled;
