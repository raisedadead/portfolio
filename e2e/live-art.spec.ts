import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const ROUTES = ['/', '/story', '/uses', '/blog', '/blog/tags', '/no-such-page'];
const LONGEST_MS = 5000;

/** Brings each picture of the page into view, one after the other. */
async function* seenPictures(page: Page) {
  const pictures = await page.locator('[data-live-art]:visible').all();
  expect(pictures.length).toBeGreaterThan(0);
  for (const picture of pictures) {
    await picture.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(picture).toHaveClass(/\bplaying\b/);
    yield picture;
  }
}

test.describe('Moving details of the pictures', () => {
  test('play when the visitor sees them, and end in time', async ({ page }) => {
    for (const route of ROUTES) {
      await page.goto(route);
      for await (const picture of seenPictures(page)) {
        const ends = await picture.evaluate((element) =>
          element
            .getAnimations({ subtree: true })
            // The scroll position drives the entrance of a picture. That is not one of its details.
            .filter(({ timeline }) => timeline === document.timeline)
            .map(({ effect }) => Number(effect!.getComputedTiming().endTime))
        );
        expect(ends.length, route).toBeGreaterThan(0);
        expect(Math.max(...ends), route).toBeLessThan(LONGEST_MS);
      }
    }
  });

  test('stay still when the visitor asks for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const route of ROUTES) {
      await page.goto(route);
      for await (const picture of seenPictures(page)) {
        expect(await picture.evaluate((element) => element.getAnimations({ subtree: true }).length), route).toBe(0);
      }
    }
  });

  test('never make the page wider', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    for (const route of ROUTES) {
      await page.goto(route);
      for await (const _ of seenPictures(page)) {
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(extra, route).toBeLessThanOrEqual(0);
      }
    }
  });

  test('the pieces of every picture load', async ({ page }) => {
    for (const route of ROUTES) {
      await page.goto(route);
      const broken = await page
        .locator('[data-live-art] img.art-part')
        .evaluateAll(async (pieces: Array<HTMLImageElement>) => {
          const loaded = await Promise.all(
            pieces.map(async (piece) => {
              piece.loading = 'eager';
              return piece.decode().then(
                () => undefined,
                () => piece.src
              );
            })
          );
          return loaded.filter(Boolean);
        });
      expect(broken, route).toEqual([]);
    }
  });
});
