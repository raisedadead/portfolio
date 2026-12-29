import { test, expect } from '@playwright/test';
import metrics from '../src/data/metrics.json' with { type: 'json' };

test.describe('Server-rendered pages', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 720 } });

  for (const route of [
    '/',
    '/story',
    '/about',
    '/contact',
    '/uses',
    '/terms',
    '/privacy',
    '/refunds',
    '/blog',
    '/blog/tags',
    '/blog/tags/testing',
    '/blog/how-to-quickly-remove-multiple-entries-from-the-ssh-knownhosts-file'
  ]) {
    test(`${route} renders without JavaScript at 320px`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page).toHaveTitle(/\S/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
  }
});

test.describe('Prerendered pages', () => {
  test('are static assets with security headers', async ({ request }) => {
    for (const route of ['/about', '/contact', '/uses', '/terms', '/privacy', '/refunds']) {
      const response = await request.get(route, { maxRedirects: 0 });
      expect(response.status(), route).toBe(200);
      expect(response.headers()['server-timing'], route).toBeUndefined();
      expect(response.headers(), route).toMatchObject({
        'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
        'referrer-policy': 'same-origin',
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN'
      });
    }
  });

  test('a trailing slash redirects to the canonical URL', async ({ request }) => {
    const response = await request.get('/uses/', { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe('/uses');
  });
});

test.describe('About and Contact', () => {
  test('both pages show who runs the business and how to reach it, with no click', async ({ page }) => {
    for (const [route, name] of [
      ['/about', 'About'],
      ['/contact', 'Contact']
    ]) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
      await expect(page.locator('main .email-rtl').first(), route).toBeVisible();
      await expect(page.getByText('Registered Office').first(), route).toBeVisible();
    }
  });
});

test.describe('Story and Uses', () => {
  test('the greeting leads to the questions and to the calendar', async ({ page }) => {
    await page.goto('/story');
    const hello = page.getByRole('region', { name: 'Say hello' });
    await expect(hello.getByRole('link', { name: 'Ask me anything' })).toHaveAttribute('href', '/ama');
    await expect(hello.getByRole('button', { name: 'Book a meeting' })).toHaveAttribute('data-book-meeting');
  });

  test('every building of the skyline is as tall as its year', async ({ page }) => {
    await page.goto('/story');
    const list = await page.locator('.skyline li').allTextContents();
    const counts = list.map((text) => Number(/: ([\d,]+) contributions/.exec(text)![1].replaceAll(',', '')));
    expect(counts).toHaveLength(Object.keys(metrics.contributions).length);
    const heights = await page
      .locator('.skyline .city:visible .tower')
      .evaluateAll((towers) =>
        towers.map((tower) => tower.querySelector<SVGPathElement>('.wall')?.getBBox().height ?? 0)
      );
    const tallest = Math.max(...counts);
    const floor = (Math.max(...heights) * 250) / tallest;
    for (const [index, count] of counts.entries()) {
      // The unfinished building of this year has walls around its whole floors only.
      const isOpen = index === counts.length - 1 && count < tallest;
      const floors = isOpen ? Math.floor(count / 250) : count / 250;
      expect(Math.abs(heights[index] - floors * floor)).toBeLessThan(1);
    }
  });

  test('no part of the uses page is wider than the screen', async ({ page }) => {
    for (const width of [375, 640, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/uses');
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra, `at ${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test('every address inside the uses page keeps working', async ({ page }) => {
    await page.goto('/uses');
    for (const id of [
      'apple-macbook-pro-14-inch-2021',
      'audio-video-setup',
      'browser-extensions',
      'dell-xps-15-9500-2020',
      'deskpi-super6c-2022',
      'development-environment',
      'development-tools',
      'display-peripherals',
      'entertainment-media',
      'file-management-backup',
      'hardware',
      'keychron-q1-v2-ansi-with-knob',
      'macos-system-tools',
      'mobile-wearable-devices',
      'operating-systems',
      'philosophy',
      'productivity-communication',
      'security-power',
      'security-privacy',
      'setup-philosophy',
      'software',
      'terminal-shell',
      'workspace-lighting'
    ]) {
      await expect(page.locator(`#${id}`), id).toHaveCount(1);
    }
  });
});

test.describe('Missing content', () => {
  test('an unknown address, post or topic gives the 404 page', async ({ page }) => {
    for (const route of ['/no-such-page', '/blog/no-such-post', '/blog/tags/no-such-topic']) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBe(404);
      await expect(page.getByRole('heading', { level: 1, name: 'Page Not Found' })).toBeVisible();
    }
  });

  test('a draft stays hidden', async ({ request }) => {
    expect((await request.get('/blog/fixture-draft')).status()).toBe(404);
    expect((await request.get('/blog/tags/fixture-draft')).status()).toBe(404);
    for (const route of ['/', '/blog', '/blog/tags', '/sitemap.xml']) {
      expect(await (await request.get(route)).text(), route).not.toMatch(/fixture-draft/);
    }
  });

  test('an old topic address leads to the new one', async ({ request }) => {
    for (const [source, destination] of [
      ['/blog/tag/testing', '/blog/tags/testing'],
      ['/blog/tag', '/blog/tags']
    ]) {
      const response = await request.get(source, { maxRedirects: 0 });
      expect(response.status(), source).toBe(301);
      expect(response.headers().location, source).toBe(destination);
    }
  });
});

test.describe('Assets', () => {
  test('critical assets load without 404', async ({ page }) => {
    const failedRequests: Array<string> = [];

    page.on('response', (response) => {
      if (response.status() === 404) {
        const url = response.url();
        // Ignore expected 404s like favicon variations
        if (!url.includes('favicon') && !url.includes('apple-touch-icon') && !url.includes('manifest')) {
          failedRequests.push(url);
        }
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    expect(failedRequests).toHaveLength(0);
  });
});

test('the footer shows the year of today, also on a page from an older build', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2031-01-01T12:00:00'));
  await page.goto('/about');
  const footer = page.getByRole('contentinfo');
  await expect(footer).toContainText('2012-2031');
  await footer.getByRole('link', { name: 'Terms' }).click();
  await expect(page).toHaveURL(/\/terms$/);
  await expect(footer).toContainText('2012-2031');
  await page.goto('/story');
  await expect(footer).toContainText('2012-2031');
  await expect(page.locator('[data-tower] > *').first()).toBeAttached();
});
