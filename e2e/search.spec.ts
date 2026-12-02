import { test, expect, type Page } from '@playwright/test';

// Most tests run with a consent decision already made so the banner
// doesn't overlap the page; the consent flow has its own test.
test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([
    { name: 'sc_search_consent', value: 'denied', url: baseURL! },
  ]);
});

const searchbox = (page: Page) => page.getByRole('combobox', { name: 'Search', exact: true });

test.describe('Search experience (mock mode)', () => {
  test('renders server-side results on initial load', async ({ page }) => {
    await page.goto('/search?q=sitecore');
    await expect(searchbox(page)).toHaveValue('sitecore');
    await expect(page.getByText(/Showing \d+ of \d+/)).toBeVisible();
    await expect(page.locator('a[href^="/docs/"]').first()).toBeVisible();
    await expect(page.getByText(/demo mode/i)).toBeVisible();
  });

  test('typing updates the URL query string', async ({ page }) => {
    await page.goto('/search');
    await searchbox(page).fill('facets');
    await expect(page).toHaveURL(/q=facets/, { timeout: 5_000 });
    await expect(page.locator('mark').first()).toHaveText(/facets/i);
  });

  test('preview search shows suggestions and top hits while typing', async ({ page }) => {
    await page.goto('/search');
    await searchbox(page).pressSequentially('pagin', { delay: 30 });
    const listbox = page.getByRole('listbox', { name: /search suggestions/i });
    await expect(listbox).toBeVisible();
    await expect(listbox.getByRole('option').first()).toContainText(/pagin/i);
  });

  test('pagination updates the page param', async ({ page }) => {
    await page.goto('/search?q=sitecore');
    const next = page.getByRole('button', { name: 'Next page' });
    await expect(next).toBeEnabled();
    await next.click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(/Page 2 of/)).toBeVisible();
  });

  test('facet selection filters results and can be removed via chip', async ({ page }) => {
    await page.goto('/search?q=sitecore');
    const before = await page.getByText(/Showing \d+ of (\d+)/).textContent();
    const video = page.getByRole('checkbox', { name: /video/i });
    await video.click();
    await expect(video).toBeChecked(); // optimistic
    await expect(page).toHaveURL(/f\.type=facetid_type_video/);
    await expect(page.getByText(/Showing \d+ of \d+/)).not.toHaveText(before!);
    await page.getByRole('button', { name: /remove filter content type: video/i }).click();
    await expect(page).not.toHaveURL(/f\.type=/);
  });

  test('sort sends name and order', async ({ page }) => {
    await page.goto('/search?q=sitecore');
    await page.getByRole('combobox', { name: /sort/i }).selectOption('title:desc');
    await expect(page).toHaveURL(/sort=title%3Adesc/);
  });

  test('locale switch updates the lang param', async ({ page }) => {
    await page.goto('/search?q=sitecore');
    await page.getByRole('combobox', { name: /language/i }).selectOption('fr-FR');
    await expect(page).toHaveURL(/lang=fr-FR/i);
  });

  test('near-me geo filter narrows results', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 12.9716, longitude: 77.5946 });
    await page.goto('/search');
    await page.getByRole('button', { name: /near me/i }).click();
    await expect(page).toHaveURL(/near=12\.97/);
    await expect(page.getByRole('button', { name: /within 50 km/i })).toBeVisible();
  });

  test('empty search shows a helpful empty state', async ({ page }) => {
    await page.goto('/search?q=zzzzzzzzznotfound');
    await expect(page.getByText(/no results/i)).toBeVisible();
  });

  test('API returns JSON for the same state', async ({ request }) => {
    const res = await request.get('/api/search?q=sitecore&sort=title:asc');
    expect(res.ok()).toBe(true);
    const json = await res.json();
    expect(json.source).toBe('mock');
    expect(json.items.length).toBeGreaterThan(0);
  });
});

test.describe('Consent', () => {
  test('banner asks once and remembers the choice', async ({ page, context }) => {
    await context.clearCookies();
    await page.goto('/search');
    const banner = page.getByRole('region', { name: /cookie consent/i });
    await expect(banner).toBeVisible();
    await banner.getByRole('button', { name: /accept/i }).click();
    await expect(banner).toBeHidden();
    await page.reload();
    await expect(page.getByRole('region', { name: /cookie consent/i })).toHaveCount(0);
  });
});
