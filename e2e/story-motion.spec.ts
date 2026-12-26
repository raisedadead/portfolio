import { expect, test } from '@playwright/test';

test.describe('Story motion', () => {
  for (const name of ['tiptoe', 'lurk', 'punch', 'horizon']) {
    test(`the ${name} art moves with the scroll position`, async ({ page }) => {
      await page.goto('/');
      const art = page.locator(`.${name}`).last();
      const translateAt = (offset: number) =>
        art.evaluate(async (element, distance) => {
          const top = element.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top: top - window.innerHeight + distance, behavior: 'instant' });
          await new Promise((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(resolve));
          });
          return getComputedStyle(element).translate;
        }, offset);
      expect(await translateAt(10)).not.toBe(await translateAt(180));
    });
  }

  test('the art stays still when the visitor asks for reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const route of ['/', '/no-such-page']) {
      await page.goto(route);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    }
  });

  test('a direct link to a gear panel keeps its title below the sticky bar', async ({ page }) => {
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('about:blank');
      await page.goto('/uses#terminal-shell');
      const title = page.getByRole('heading', { name: 'Terminal & Shell' });
      await expect(title).toBeInViewport();
      const bar = page.getByRole('navigation', { name: 'On this page' });
      await expect
        .poll(
          async () =>
            (await title.boundingBox())!.y - ((await bar.boundingBox())!.y + (await bar.boundingBox())!.height)
        )
        .toBeGreaterThan(0);
      await page.waitForTimeout(500);
      const barBox = (await bar.boundingBox())!;
      expect((await title.boundingBox())!.y).toBeGreaterThan(barBox.y + barBox.height);
    }
  });
});
