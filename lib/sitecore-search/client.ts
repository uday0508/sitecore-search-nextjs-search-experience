export type SitecoreSearchConfig = {
  edgeContextId: string;
  siteName: string;
  widgetId: string;
  entity: string;
  suggestionBlock: string;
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

  const enabled = Boolean(edgeContextId && siteName && widgetId && entity);

  return {
    edgeContextId: edgeContextId ?? '',
    siteName: siteName ?? '',
    widgetId: widgetId ?? '',
    entity: entity ?? '',
    suggestionBlock,
    enabled,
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