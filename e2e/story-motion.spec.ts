import { expect, test } from '@playwright/test';

test.describe('Story motion', () => {
  for (const [name, route] of [
    ['tiptoe', '/'],
    ['lurk', '/uses']
  ]) {
    test(`the ${name} art moves with the scroll position`, async ({ page }) => {
      await page.goto(route);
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

  test('an old address of the gear page shows and marks its words', async ({ page }) => {
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const id of [
        'apple-macbook-pro-14-inch-2021',
        'keychron-q1-v2-ansi-with-knob',
        'deskpi-super6c-2022',
        'security-power'
      ]) {
        await page.goto('about:blank');
        await page.goto(`/uses#${id}`);
        const words = page.locator('.gear-note:target, h2:target + .gear-note');
        await expect(words).toBeInViewport();
        await expect(words).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      }
    }
  });
});
