import { test, expect } from '@playwright/test';

test.describe('Search experience', () => {
  test('renders results on initial load', async ({ page }) => {
    await page.goto('/search?q=sitecore');
    await expect(page.getByRole('searchbox')).toHaveValue('sitecore');
    await expect(page.getByText(/Showing \d+ of \d+/)).toBeVisible();
    await expect(page.locator('a[href^="/docs/"]').first()).toBeVisible();
  });

  test('typing updates the URL query string', async ({ page }) => {
    await page.goto('/search');
    const input = page.getByRole('searchbox');
    await input.fill('facets');
    await expect(page).toHaveURL(/q=facets/, { timeout: 5_000 });
  });

  test('pagination updates the page param', async ({ page }) => {
    await page.goto('/search?q=sitecore');

    const next = page.getByRole('button', { name: /next/i });
    await next.waitFor({ state: 'visible', timeout: 10_000 });
    await expect(next).toBeEnabled();
    await next.click();

    await expect(page).toHaveURL(/page=2/);
  });

  test('locale switch updates the lang param', async ({ page }) => {
    await page.goto('/search?q=sitecore');
    await page.getByRole('combobox', { name: /language/i }).selectOption('fr-FR');
    await expect(page).toHaveURL(/lang=fr-FR/i);
  });

  test('empty search shows a helpful empty state', async ({ page }) => {
    await page.goto('/search?q=zzzzzzzzznotfound');
    await expect(page.getByText(/no results/i)).toBeVisible();
  });
});