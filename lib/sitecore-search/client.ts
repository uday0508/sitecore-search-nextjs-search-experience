/**
 * Reads and validates Sitecore Search / Cloud SDK configuration from
 * environment variables. Nothing else in this repo reads `process.env`
 * directly for Sitecore Search settings — everything goes through here,
 * so there's exactly one place to update if a variable name changes.
 */

export interface SitecoreSearchRuntimeConfig {
  sitecoreEdgeContextId: string;
  siteName: string;
  entity: string;
  widgetId: string;
  /** Name of the Suggestion Block configured in Sitecore Search (CEC), used for keyphrase suggestions. */
  suggestionBlockName: string;
  language: string;
  country: string;
  pageSize: number;
}

export class SitecoreSearchConfigError extends Error {
  constructor(missingVars: string[]) {
    super(
      `Sitecore Search is not configured. Missing environment variable(s): ${missingVars.join(
        ', ',
      )}. Copy .env.example to .env.local and fill in the values from Sitecore Cloud Portal / the Search CEC.`,
    );
    this.name = 'SitecoreSearchConfigError';
  }
}

function readConfig(): SitecoreSearchRuntimeConfig {
  const sitecoreEdgeContextId = process.env.NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID ?? '';
  const siteName = process.env.NEXT_PUBLIC_SITECORE_SITE_NAME ?? '';
  const widgetId = process.env.NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID ?? '';

  const missing: string[] = [];
  if (!sitecoreEdgeContextId) missing.push('NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID');
  if (!siteName) missing.push('NEXT_PUBLIC_SITECORE_SITE_NAME');
  if (!widgetId) missing.push('NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID');

  if (missing.length > 0) {
    throw new SitecoreSearchConfigError(missing);
  }

  const pageSizeRaw = process.env.NEXT_PUBLIC_SITECORE_SEARCH_PAGE_SIZE;
  const pageSize = pageSizeRaw ? Number.parseInt(pageSizeRaw, 10) : 12;

  return {
    sitecoreEdgeContextId,
    siteName,
    entity: process.env.NEXT_PUBLIC_SITECORE_SEARCH_ENTITY ?? 'content',
    widgetId,
    suggestionBlockName: process.env.NEXT_PUBLIC_SITECORE_SEARCH_SUGGESTION_BLOCK ?? 'title_context_aware',
    language: process.env.NEXT_PUBLIC_SITECORE_SEARCH_LANGUAGE ?? 'en',
    country: process.env.NEXT_PUBLIC_SITECORE_SEARCH_COUNTRY ?? 'us',
    pageSize: Number.isFinite(pageSize) && pageSize > 0 ? pageSize : 12,
  };
}

/**
 * Returns the validated runtime config, or throws `SitecoreSearchConfigError`
 * listing exactly which environment variables are missing.
 */
export function getSitecoreSearchConfig(): SitecoreSearchRuntimeConfig {
  return readConfig();
}

/**
 * Non-throwing check, used by the UI layer to decide whether to call the
 * real Sitecore Search API or fall back to local demo data.
 */
export function isSitecoreSearchConfigured(): boolean {
  try {
    readConfig();
    return true;
  } catch {
    return false;
  }
}
