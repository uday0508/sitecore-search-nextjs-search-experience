import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getSitecoreSearchConfig, isSitecoreSearchConfigured, SitecoreSearchConfigError } from '../../lib/sitecore-search/client';

const ENV_KEYS = [
  'NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID',
  'NEXT_PUBLIC_SITECORE_SITE_NAME',
  'NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID',
  'NEXT_PUBLIC_SITECORE_SEARCH_ENTITY',
  'NEXT_PUBLIC_SITECORE_SEARCH_PAGE_SIZE',
] as const;

const originalEnv: Record<string, string | undefined> = {};

beforeEach(() => {
  for (const key of ENV_KEYS) {
    originalEnv[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});

describe('getSitecoreSearchConfig', () => {
  it('throws SitecoreSearchConfigError listing missing variables', () => {
    expect(() => getSitecoreSearchConfig()).toThrow(SitecoreSearchConfigError);
    try {
      getSitecoreSearchConfig();
    } catch (error) {
      expect((error as Error).message).toContain('NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID');
      expect((error as Error).message).toContain('NEXT_PUBLIC_SITECORE_SITE_NAME');
      expect((error as Error).message).toContain('NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID');
    }
  });

  it('returns a valid config with defaults applied when required vars are set', () => {
    process.env.NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID = 'ctx-123';
    process.env.NEXT_PUBLIC_SITECORE_SITE_NAME = 'my-site';
    process.env.NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID = 'rfkid_7';

    const config = getSitecoreSearchConfig();

    expect(config.sitecoreEdgeContextId).toBe('ctx-123');
    expect(config.siteName).toBe('my-site');
    expect(config.widgetId).toBe('rfkid_7');
    expect(config.suggestionBlockName).toBe('title_context_aware'); // default
    expect(config.entity).toBe('content'); // default
    expect(config.pageSize).toBe(12); // default
  });

  it('respects a custom page size', () => {
    process.env.NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID = 'ctx-123';
    process.env.NEXT_PUBLIC_SITECORE_SITE_NAME = 'my-site';
    process.env.NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID = 'rfkid_7';
    process.env.NEXT_PUBLIC_SITECORE_SEARCH_PAGE_SIZE = '24';

    expect(getSitecoreSearchConfig().pageSize).toBe(24);
  });
});

describe('isSitecoreSearchConfigured', () => {
  it('returns false when required vars are missing', () => {
    expect(isSitecoreSearchConfigured()).toBe(false);
  });

  it('returns true when required vars are present', () => {
    process.env.NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID = 'ctx-123';
    process.env.NEXT_PUBLIC_SITECORE_SITE_NAME = 'my-site';
    process.env.NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID = 'rfkid_7';

    expect(isSitecoreSearchConfigured()).toBe(true);
  });
});
