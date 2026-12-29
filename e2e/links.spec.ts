import { expect, test } from '@playwright/test';

test('every link inside the site leads to a page and to a place on it', async ({ page, request, baseURL }) => {
  const links = new Map<string, string>();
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
    await page.goto(route);
    const targets = await page
      .locator('a[href]')
      .evaluateAll((anchors: Array<HTMLAnchorElement>) => anchors.map(({ href }) => href));
    expect(targets.length, route).toBeGreaterThan(0);
    for (const target of targets) {
      if (new URL(target).origin === new URL(page.url()).origin) {
        links.set(target, route);
      }
    }
  }
  expect(links.size).toBeGreaterThan(10);

  const pages = new Map<string, string>();
  for (const [target, from] of links) {
    const { pathname, hash } = new URL(target, baseURL);
    if (!pages.has(pathname)) {
      const response = await request.get(pathname, { maxRedirects: 0 });
      expect(response.status(), `${pathname}, linked from ${from}`).toBeLessThan(400);
      pages.set(pathname, await response.text());
    }
    if (hash) {
      expect(pages.get(pathname), `${target}, linked from ${from}`).toMatch(
        new RegExp(`id=["']?${RegExp.escape(decodeURIComponent(hash.slice(1)))}["'\\s>]`)
      );
    }
  }
});
