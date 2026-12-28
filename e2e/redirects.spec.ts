import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const rules = readFileSync('public/_redirects', 'utf8')
  .split('\n')
  .filter((line) => line.trim())
  .map((line) => line.trim().split(/\s+/));

test('every short address leads to its page', async ({ request, baseURL }) => {
  for (const [source, destination, status] of rules) {
    const response = await request.get(source, { maxRedirects: 0 });
    expect(response.status(), source).toBe(Number(status));
    expect(new URL(response.headers().location, baseURL).href, source).toBe(new URL(destination, baseURL).href);
  }
});

test('the addresses that people know keep working', async ({ request }) => {
  for (const source of ['/meet', '/ama', '/contact', '/links', '/admin', '/blog/admin']) {
    // A browser keeps a permanent redirect for ever, so these stay temporary.
    expect((await request.get(source, { maxRedirects: 0 })).status(), source).toBe(302);
  }
});
