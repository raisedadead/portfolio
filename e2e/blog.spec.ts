import { test, expect } from '@playwright/test';

const POST = '/blog/how-to-quickly-remove-multiple-entries-from-the-ssh-knownhosts-file';

const isTelemetryHost = (rawUrl: string): boolean => {
  try {
    const { hostname } = new URL(rawUrl);
    return hostname === 'sentry.io' || hostname.endsWith('.sentry.io');
  } catch {
    return false;
  }
};

test.describe('Blog', () => {
  test.describe('Blog Index', () => {
    test('load more reveals additional posts', async ({ page }) => {
      await page.goto('/blog');
      await page.locator('astro-island[component-url*="PostGrid"]:not([ssr])').waitFor();
      const cards = page.locator('[data-blog-post-id]');
      await expect(cards).toHaveCount(6);
      await page.getByRole('button', { name: /^More! \d+ more posts$/ }).click();
      await expect.poll(() => cards.count()).toBeGreaterThan(6);
      await expect(cards.nth(6)).toBeVisible();
    });

    test('topic filter narrows the grid and clears on a second press', async ({ page }) => {
      await page.goto('/blog');
      await page.locator('astro-island[component-url*="PostGrid"]:not([ssr])').waitFor();
      const cards = page.locator('[data-blog-post-id]');
      const chip = page.getByRole('button', { name: /^#testing/ });
      await chip.click();
      await expect(chip).toHaveAttribute('aria-pressed', 'true');
      await expect(cards).toHaveCount(4);
      await expect(page.getByText("That's all 4 posts tagged #testing.")).toBeVisible();
      await chip.click();
      await expect(chip).toHaveAttribute('aria-pressed', 'false');
      await expect(cards).toHaveCount(6);
    });

    test('topic filter hides chips that overflow the first row', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto('/blog');
      await page.locator('astro-island[component-url*="PostGrid"]:not([ssr])').waitFor();
      const group = page.getByRole('group', { name: 'Topics' });
      const allChips = await group.locator('button').count();
      const visibleChips = group.getByRole('button');
      await expect.poll(() => visibleChips.count()).toBeLessThan(allChips);
      const groupBox = await group.boundingBox();
      expect(groupBox).not.toBeNull();
      for (const chip of await visibleChips.all()) {
        const chipBox = await chip.boundingBox();
        expect(chipBox).not.toBeNull();
        expect(chipBox!.x).toBeGreaterThanOrEqual(groupBox!.x);
        expect(chipBox!.y).toBeGreaterThanOrEqual(groupBox!.y);
        expect(chipBox!.x + chipBox!.width).toBeLessThanOrEqual(groupBox!.x + groupBox!.width + 1);
        expect(chipBox!.y + chipBox!.height).toBeLessThanOrEqual(groupBox!.y + groupBox!.height + 1);
      }
      await expect(page.getByRole('link', { name: /^All topics/ })).toBeVisible();
    });

    test('search returns a matching article and an empty state', async ({ page }) => {
      await page.goto('/blog');
      await page.locator('astro-island[component-url*="BlogSearch"]:not([ssr])').waitFor();
      const search = page.getByRole('combobox');
      await search.fill('dockerignore');
      const result = page.getByRole('option', { name: /How to use a .dockerignore file/i });
      await expect(result).toBeVisible();
      await expect(result).toHaveAttribute(
        'href',
        '/blog/how-to-use-a-dockerignore-file-a-comprehensive-guide-with-examples'
      );
      await search.fill('no-matching-article-12345');
      await expect(page.getByRole('status').filter({ hasText: 'No posts match your search' })).toBeAttached();
      await expect(page.getByRole('option')).toHaveCount(0);
    });
  });

  test.describe('Blog Post', () => {
    test('shows its cover, its tags and its code', async ({ page }) => {
      await page.goto(POST);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const cover = page.locator('main img').first();
      await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      await expect(page.getByRole('list', { name: 'Tags' }).getByRole('link').first()).toHaveAttribute(
        'href',
        /^\/blog\/tags\/./
      );
      await expect(page.locator('pre code').filter({ hasText: 'ssh-keygen' }).first()).toBeVisible();
    });
  });

  test.describe('Tags', () => {
    test('tag page shows filtered posts', async ({ page }) => {
      await page.goto('/blog/tags');

      // Should have the topics heading
      await expect(page.getByRole('heading', { name: 'Topics', level: 1 })).toBeVisible();

      // Click on a tag
      const firstTag = page.locator('a[href*="/blog/tags/"]').first();
      await firstTag.click();

      // Should be on tag page
      await expect(page).toHaveURL(/\/blog\/tags\/.+/);

      // Should show posts for that tag
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    });
  });
});

test('the list and a post log no errors', async ({ page }) => {
  const errors: Array<string> = [];
  page.on('console', (message) => {
    const isTelemetry = isTelemetryHost(message.location().url) || message.text().includes('Sentry');
    if (message.type() === 'error' && !isTelemetry) {
      errors.push(message.text());
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));
  for (const route of ['/blog', POST]) {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    expect(errors, route).toEqual([]);
  }
});
