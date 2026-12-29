import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import metrics from '../src/data/metrics.json' with { type: 'json' };

const snapshot = (page: Page) =>
  page
    .locator('.city:visible :is([data-vehicle], [data-cable], [data-cloud])')
    .evaluateAll((items) => items.map((item) => item.getAttribute('transform') ?? item.getAttribute('d')).join());

const hasMoved = async (page: Page) => {
  const before = await snapshot(page);
  await page.waitForTimeout(400);
  return before !== (await snapshot(page));
};

test.describe('Story motion', () => {
  test('some art moves with the scroll position', async ({ page }) => {
    for (const [name, route] of [
      ['tiptoe', '/'],
      ['lurk', '/story']
    ]) {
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
      expect(await translateAt(10), name).not.toBe(await translateAt(180));
    }
  });

  test('the art stays still when the visitor asks for reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const route of ['/', '/no-such-page']) {
      await page.goto(route);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    }
  });

  test('an old address of the gear page shows and marks its words', async ({ page }) => {
    for (const id of ['keychron-q1-v2-ansi-with-knob', 'security-power']) {
      await page.goto('about:blank');
      await page.goto(`/uses#${id}`);
      const words = page.locator('.gear-note:target, h2:target + .gear-note');
      await expect(words).toBeInViewport();
      await expect(words).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    }
  });

  test.describe('the city on the story page', () => {
    test('moves, and rests when the visitor pauses it', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 900 });
      await page.goto('/story');
      await page.locator('.city:visible .road').scrollIntoViewIfNeeded();
      await expect(page.locator('.skyline')).toHaveAttribute('data-build', 'done', { timeout: 15_000 });
      await expect.poll(() => hasMoved(page)).toBe(true);
      const pause = page.getByRole('button', { name: 'Pause the city' });
      await pause.focus();
      await page.keyboard.press('Enter');
      await expect(pause).toHaveAttribute('aria-pressed', 'true');
      expect(await hasMoved(page)).toBe(false);
      await page.keyboard.press('Enter');
      await expect.poll(() => hasMoved(page)).toBe(true);
    });

    test('stands still for a visitor who asks for less motion, at the right time of day', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const [time, mood, clock] of [
        ['2026-12-28T13:00:00+05:30', 'day', '1:00 p.m.'],
        ['2026-12-28T02:00:00+05:30', 'night', '2:00 a.m.']
      ]) {
        await page.clock.setFixedTime(new Date(time));
        await page.goto('/story');
        await page.locator('.skyline').scrollIntoViewIfNeeded();
        await expect(page.locator('.skyline')).toHaveAttribute('data-mood', mood);
        await expect(page.locator('.skyline [data-clock]')).toHaveText(clock);
        await expect(page.getByRole('button', { name: 'Pause the city' })).toBeHidden();
        expect(await hasMoved(page)).toBe(false);
        await expect(page.locator('.city:visible [data-tower]').first()).toBeVisible();
      }
    });

    for (const width of [375, 1280]) {
      test(`builds itself once and ends as the picture of the server (${width}px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/story');
        const panel = page.locator('.skyline');
        const towers = page.locator('.city:visible [data-tower]');
        await expect(panel).toHaveAttribute('data-build', 'waits');
        await expect(towers.first()).toBeHidden();
        const height = await panel.evaluate((element) => element.getBoundingClientRect().height);
        await page.locator('.city:visible .road').scrollIntoViewIfNeeded();
        await expect(panel).toHaveAttribute('data-build', 'done', { timeout: 15_000 });
        expect(await panel.evaluate((element) => element.getBoundingClientRect().height)).toBe(height);
        await expect(towers.last()).toHaveAttribute('data-year', Object.keys(metrics.contributions).at(-1)!);
        const left = await page
          .locator('.city:visible :is([data-tower], [data-site], [data-sleeper], [data-label], [data-street])')
          .evaluateAll(
            (items) =>
              items.filter(
                (item) =>
                  getComputedStyle(item).visibility !== 'visible' ||
                  (item.matches('[data-tower], [data-site], [data-sleeper]') && item.hasAttribute('transform'))
              ).length
          );
        expect(left).toBe(0);
        await expect(page.locator('.city:visible [data-year="2026"] [data-count-up]')).toHaveText(
          metrics.contributions['2026'].toLocaleString('en')
        );
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await page.locator('.city:visible .road').scrollIntoViewIfNeeded();
        await expect(panel).toHaveAttribute('data-build', 'done');
      });
    }

    test('stays whole when the visitor turns the tablet before the city builds', async ({ page }) => {
      const panel = page.locator('.skyline');
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.goto('/story');
      await expect(panel).toHaveAttribute('data-build', 'waits');
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.locator('.city:visible .road').scrollIntoViewIfNeeded();
      await expect(panel).toHaveAttribute('data-build', 'done', { timeout: 15_000 });
      await page.setViewportSize({ width: 768, height: 1024 });
      await expect(page.locator('.city-tablet [data-tower]').first()).toBeVisible();
    });

    test('stands at once when the visitor pauses it, and without JavaScript', async ({ page, browser }) => {
      await page.goto('/story');
      await page.getByRole('button', { name: 'Pause the city' }).click();
      await expect(page.locator('.city:visible [data-tower]').first()).toBeVisible();
      await expect(page.locator('.city:visible [data-sleeper]')).toBeVisible();

      const context = await browser.newContext({ javaScriptEnabled: false });
      const still = await context.newPage();
      await still.goto(page.url());
      await expect(still.locator('.city-desktop [data-tower]').first()).toBeVisible();
      await expect(still.locator('.city-desktop [data-site]')).toBeVisible();
      await context.close();
    });

    test('jams in the morning and is free at night', async ({ page }) => {
      const read = async (time: string) => {
        await page.clock.setFixedTime(new Date(time));
        await page.goto('/story');
        await page.locator('.city:visible .road').scrollIntoViewIfNeeded();
        await expect(page.locator('.skyline')).toHaveAttribute('data-build', 'done', { timeout: 15_000 });
        const vehicles = await page
          .locator('.city:visible [data-vehicle]')
          .evaluateAll((items) => items.filter((item) => !item.getAttribute('transform')?.includes('-999')).length);
        return { vehicles, wait: await page.locator('.city:visible [data-wait]').textContent() };
      };
      const rush = await read('2026-12-28T09:00:00+05:30');
      expect(rush.vehicles).toBeGreaterThan(10);
      expect(rush.wait).toMatch(/^[12] h/);
      const night = await read('2026-12-29T03:00:00+05:30');
      expect(night.vehicles).toBeLessThan(6);
      expect(night.wait).toMatch(/^\d min$/);
    });

    test('shows the number of a narrow building on a phone', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 900 });
      await page.goto('/story');
      const tip = page.locator('.city-phone [data-tip="2019"]');
      await expect(tip).toBeHidden();
      await page.locator('.city-phone .road').scrollIntoViewIfNeeded();
      await page.locator('.city-phone [data-year="2019"] .touch').hover();
      await expect(tip).toBeVisible();
      await expect(tip).toHaveText(metrics.contributions['2019'].toLocaleString('en'));
    });

    test('comes back to life after a visit to another page', async ({ page }) => {
      await page.goto('/story');
      await page.getByRole('navigation').getByRole('link', { name: 'Uses' }).first().click();
      await page.waitForURL('**/uses');
      await page.goBack();
      await page.waitForURL('**/story');
      await page.locator('.skyline').scrollIntoViewIfNeeded();
      await expect.poll(() => hasMoved(page)).toBe(true);
    });
  });
});
