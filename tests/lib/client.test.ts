import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  getSearchConfig,
  getSitecoreSearchConfig,
  isSitecoreSearchConfigured,
  assertSearchConfigured,
  SitecoreSearchConfigError,
} from '../../lib/sitecore-search/client';

const ENV_KEYS = [
  'SITECORE_SEARCH_EDGE_CONTEXT_ID',
  'SITECORE_SEARCH_SITE_NAME',
  'SITECORE_SEARCH_WIDGET_ID',
  'SITECORE_SEARCH_ENTITY',
  'SITECORE_SEARCH_SUGGESTION_BLOCK',
  'NEXT_PUBLIC_SITECORE_SEARCH_EDGE_CONTEXT_ID',
  'NEXT_PUBLIC_SITECORE_SEARCH_SITE_NAME',
  'NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID',
  'NEXT_PUBLIC_SITECORE_SEARCH_ENTITY',
  'NEXT_PUBLIC_SITECORE_SEARCH_SUGGESTION_BLOCK',
] as const;

function clearEnv() {
  for (const k of ENV_KEYS) delete process.env[k];
}

describe('sitecore-search/client', () => {
  beforeEach(clearEnv);
  afterEach(clearEnv);

  it('reports disabled when no env vars are set', () => {
    const cfg = getSearchConfig();
    expect(cfg.enabled).toBe(false);
    expect(isSitecoreSearchConfigured()).toBe(false);
  });

  it('reports enabled when all required server env vars are set', () => {
    process.env.SITECORE_SEARCH_EDGE_CONTEXT_ID = 'ctx-123';
    process.env.SITECORE_SEARCH_SITE_NAME = 'my-site';
    process.env.SITECORE_SEARCH_WIDGET_ID = 'widget-1';
    process.env.SITECORE_SEARCH_ENTITY = 'content';

    const cfg = getSearchConfig();
    expect(cfg.enabled).toBe(true);
    expect(cfg.edgeContextId).toBe('ctx-123');
    expect(cfg.siteName).toBe('my-site');
    expect(cfg.widgetId).toBe('widget-1');
    expect(cfg.entity).toBe('content');
    expect(cfg.suggestionBlock).toBe('default');
  });

  it('falls back to NEXT_PUBLIC_ aliases', () => {
    process.env.NEXT_PUBLIC_SITECORE_SEARCH_EDGE_CONTEXT_ID = 'pub-ctx';
    process.env.NEXT_PUBLIC_SITECORE_SEARCH_SITE_NAME = 'pub-site';
    process.env.NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID = 'pub-widget';
    process.env.NEXT_PUBLIC_SITECORE_SEARCH_ENTITY = 'pub-entity';

    const cfg = getSearchConfig();
    expect(cfg.enabled).toBe(true);
    expect(cfg.edgeContextId).toBe('pub-ctx');
    expect(cfg.siteName).toBe('pub-site');
  });

  it('assertSearchConfigured throws SitecoreSearchConfigError when disabled', () => {
    expect(() => assertSearchConfigured()).toThrow(SitecoreSearchConfigError);
  });

  it('assertSearchConfigured returns config when enabled', () => {
    process.env.SITECORE_SEARCH_EDGE_CONTEXT_ID = 'ctx';
    process.env.SITECORE_SEARCH_SITE_NAME = 'site';
    process.env.SITECORE_SEARCH_WIDGET_ID = 'widget';
    process.env.SITECORE_SEARCH_ENTITY = 'content';

    const cfg = assertSearchConfigured();
    expect(cfg.widgetId).toBe('widget');
  });

  it('getSitecoreSearchConfig is an alias of getSearchConfig', () => {
    process.env.SITECORE_SEARCH_EDGE_CONTEXT_ID = 'ctx';
    process.env.SITECORE_SEARCH_SITE_NAME = 'site';
    process.env.SITECORE_SEARCH_WIDGET_ID = 'widget';
    process.env.SITECORE_SEARCH_ENTITY = 'content';

    expect(getSitecoreSearchConfig().widgetId).toBe('widget');
  });
});