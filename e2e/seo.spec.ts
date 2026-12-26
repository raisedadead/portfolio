import { expect, test } from '@playwright/test';

const POST = '/blog/how-to-quickly-remove-multiple-entries-from-the-ssh-knownhosts-file';

test.describe('Share cards', () => {
  const cards: Array<[string, string]> = [
    ['/', 'home'],
    ['/blog', 'blog'],
    ['/uses', 'uses'],
    ['/about', 'about']
  ];
  for (const [route, card] of cards) {
    test(`${route} has its own share card that loads`, async ({ page, request }) => {
      await page.goto(route);
      const image = page.locator('meta[property="og:image"]');
      await expect(image).toHaveAttribute('content', `https://mrugesh.dev/images/og/${card}.jpg`);
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /\S/);
      await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
      const response = await request.get(`/images/og/${card}.jpg`);
      expect(response.headers()['content-type']).toBe('image/jpeg');
    });
  }

  test('a post is shared as an article with its cover', async ({ page }) => {
    await page.goto(POST);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
    await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute('content', /^\d{4}-/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:\/\/mrugesh\.dev\//);
    const data = await page.locator('script[type="application/ld+json"]').textContent();
    expect(JSON.parse(data ?? '')).toMatchObject({ '@type': 'BlogPosting', url: `https://mrugesh.dev${POST}` });
  });

  test('a tag page describes the cover that it shares', async ({ page }) => {
    await page.goto('/blog/tags/docker');
    await expect(page.locator('meta[property="og:image"]')).not.toHaveAttribute('content', /images\/og/);
    await expect(page.locator('meta[property="og:image:alt"]')).not.toHaveAttribute('content', /superhero/);
  });

  test('the structured data of a post uses the canonical address', async ({ page }) => {
    await page.goto(`${POST}/`);
    const data = await page.locator('script[type="application/ld+json"]').textContent();
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(JSON.parse(data ?? '').url).toBe(canonical);
  });

  test('every icon in the head and the manifest exists', async ({ page, request }) => {
    await page.goto('/');
    const icons = await page
      .locator('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
    expect(icons).toHaveLength(4);
    const manifest: { icons: Array<{ src: string }> } = await (await request.get('/site.webmanifest')).json();
    for (const href of [...icons, ...manifest.icons.map((icon) => icon.src)]) {
      expect((await request.get(href)).status()).toBe(200);
    }
  });
});
