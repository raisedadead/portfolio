import { expect, test } from '@playwright/test';
import metrics from '../src/data/metrics.json' with { type: 'json' };

const serving = (metrics.reviewedPullRequests + 1).toLocaleString('en');

test.describe('The numbers on the home page', () => {
  test('the sign shows the number in the middle of its board', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      await expect(page.getByText(`Now serving ${serving}`)).toBeAttached();
      const off = await page.locator('[data-counter-sign]').evaluate((sign) => {
        const middle = (part: string) => {
          const box = sign.querySelector(part)!.getBoundingClientRect();
          return box.left + box.width / 2;
        };
        const board = middle('[data-face]');
        const { width: whole } = sign.querySelector('[data-face]')!.getBoundingClientRect();
        return [middle('[data-words]') - board, middle('[data-drums]') - board].map((px) => Math.abs(px) / whole);
      });
      for (const distance of off) {
        expect(distance, `at ${width}px`).toBeLessThan(0.01);
      }
    }
  });

  test('the sign rolls to the present number and comes to rest', async ({ page }) => {
    await page.goto('/');
    const sign = page.locator('[data-counter-sign]');
    const digits = () =>
      sign.locator('[data-drum] text:first-child').evaluateAll((all) => all.map((digit) => digit.textContent).join(''));
    expect(await digits()).toBe(String(metrics.reviewedPullRequests));
    await sign.scrollIntoViewIfNeeded();
    await expect.poll(digits).toBe(String(metrics.reviewedPullRequests + 1));
    await expect(sign.locator('[data-board]')).toHaveAttribute('transform', 'translate(0.00 0.00)', {
      timeout: 10_000
    });
  });

  test('the sign also rolls after a visit to another page', async ({ page }) => {
    await page.goto('/story');
    await page.evaluate(() => Object.assign(window, { sameDocument: true }));
    await page.locator('a[href="/"]').first().click();
    await expect(page).toHaveURL(/\/$/);
    const sign = page.locator('[data-counter-sign]');
    const before = await sign.innerHTML();
    await sign.scrollIntoViewIfNeeded();
    await expect.poll(() => sign.innerHTML()).not.toBe(before);
    expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true);
  });

  test('nothing moves when the visitor asks for reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const sign = page.locator('[data-counter-sign]');
    const before = await sign.innerHTML();
    await sign.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    expect(await sign.innerHTML()).toBe(before);
  });
});
