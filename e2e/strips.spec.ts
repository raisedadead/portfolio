import { expect, test } from '@playwright/test';

test.describe('Slanted strips', () => {
  for (const route of ['/', '/blog']) {
    test(`no separator cuts into a post caption on ${route}`, async ({ page }) => {
      for (const width of [320, 375, 640, 768, 1024, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        const cut = await page.locator('article[data-blog-post-id]').evaluateAll((articles) =>
          articles.flatMap((article) => {
            const caption = article.querySelector('.caption-box')!;
            caption.scrollIntoView({ block: 'center', behavior: 'instant' });
            const box = caption.getBoundingClientRect();
            const corners = [
              [box.left + 2, box.top + 2],
              [box.right - 2, box.top + 2],
              [box.left + 2, box.bottom - 2],
              [box.right - 2, box.bottom - 2]
            ];
            const isWhole = corners.every(([x, y]) => article.contains(document.elementFromPoint(x, y)));
            return isWhole ? [] : [article.getAttribute('data-blog-post-id')];
          })
        );
        expect(cut, `captions cut at ${width}px`).toEqual([]);
      }
    });
  }

  test('no separator cuts into the caption of a page title', async ({ page }) => {
    for (const route of ['/blog', '/uses', '/about']) {
      for (const width of [640, 1024, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        const gap = await page.locator('main header .caption-box').evaluate((caption) => {
          const panel = caption.closest('.slant')!;
          const slant =
            Number.parseFloat(getComputedStyle(document.documentElement).fontSize) * (innerWidth >= 1024 ? 3.75 : 2.25);
          return panel.getBoundingClientRect().right - slant - caption.getBoundingClientRect().right;
        });
        expect(gap, `${route} at ${width}px`).toBeGreaterThan(0);
      }
    }
  });

  test('the visitor in the writing band never covers its title or button', async ({ page }) => {
    for (const width of [320, 375, 400, 416, 480, 600, 639, 640, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const covered = await page.getByRole('region', { name: 'Latest writing' }).evaluate((band) => {
        const art = band.querySelector('.tiptoe')!.getBoundingClientRect();
        return [...band.querySelectorAll('h2, .comic-button')].some((item) => {
          const range = document.createRange();
          range.selectNodeContents(item);
          const box = item.matches('h2') ? range.getBoundingClientRect() : item.getBoundingClientRect();
          return (
            art.width > 0 &&
            art.left < box.right &&
            art.right > box.left &&
            art.top < box.bottom &&
            art.bottom > box.top
          );
        });
      });
      expect(covered, `at ${width}px`).toBe(false);
    }
  });

  for (const forcedColors of ['none', 'active'] as const) {
    test(`keyboard focus shows on a post and moves nothing (forced colors: ${forcedColors})`, async ({ page }) => {
      await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' });
      await page.goto('/blog');
      const link = page.locator('article[data-blog-post-id] a.slant').first();
      const look = () =>
        link.evaluate((element) => ({
          ink: getComputedStyle(element).backgroundColor,
          art: getComputedStyle(element.querySelector('.slant-art')!).clipPath,
          height: document.documentElement.scrollHeight
        }));
      const before = await look();
      expect(before.art).toContain('polygon');
      await page.locator('article[data-blog-post-id] a').first().focus();
      await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
      const after = await look();
      expect(after.ink).not.toBe(before.ink);
      expect(after.art).not.toBe(before.art);
      expect(after.height).toBe(before.height);
    });
  }
});
