import { expect, test } from '@playwright/test';
import { ART_SIZES } from '../src/data/art-sizes';

test.describe('Slanted strips', () => {
  for (const route of ['/', '/uses', '/story', '/blog']) {
    test(`no separator cuts into the words or a post caption on ${route}`, async ({ page }) => {
      for (const width of [320, 640, 1024]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        const cut = await page.locator('.slant :is(h1, h2, h3, p):not(.sr-only)').evaluateAll((blocks) =>
          blocks.flatMap((block) => {
            block.scrollIntoView({ block: 'center', behavior: 'instant' });
            const words = document.createRange();
            words.selectNodeContents(block);
            const panel = block.closest('.slant')!;
            const isWhole = [...words.getClientRects()].every((line) =>
              [line.left + 1, line.right - 1].every((x) =>
                panel.contains(document.elementFromPoint(x, line.top + line.height / 2))
              )
            );
            return isWhole ? [] : [block.textContent.trim().slice(0, 40)];
          })
        );
        expect(cut, `words cut at ${width}px`).toEqual([]);
        const boxes = await page.locator('article[data-blog-post-id]').evaluateAll((articles) =>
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
        expect(boxes, `captions cut at ${width}px`).toEqual([]);
      }
    });
  }

  test('large text stays inside the panels of a story', async ({ page }) => {
    for (const route of ['/', '/story']) {
      for (const width of [375, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route);
        await page.addStyleTag({ content: 'html { font-size: 200% } .fixed, #consent-banner { display: none }' });
        const outside = await page
          .locator(':is(.scene, .story-panel) :is(h2, h3, p):not(.sr-only)')
          .evaluateAll((blocks) =>
            blocks.flatMap((block) => {
              block.scrollIntoView({ block: 'center', behavior: 'instant' });
              const words = document.createRange();
              words.selectNodeContents(block);
              const panel = block.closest('.slant')!;
              const isWhole = [...words.getClientRects()].every((line) =>
                [line.left + 1, line.right - 1].every((x) =>
                  panel.contains(document.elementFromPoint(x, line.top + line.height / 2))
                )
              );
              return isWhole ? [] : [block.textContent.trim().slice(0, 40)];
            })
          );
        expect(outside, `${route} at ${width}px`).toEqual([]);
      }
    }
  });

  test('the sleeper and the rescue crew stay inside the skyline', async ({ page }) => {
    // The finished city, without the way it builds itself
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [320, 511, 512, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/story');
      const outside = await page.locator('.skyline').evaluate((skyline) => {
        const panel = skyline.getBoundingClientRect();
        const captions = [...skyline.querySelectorAll('figcaption .caption-box')].map((box) =>
          box.getBoundingClientRect()
        );
        return [...skyline.querySelectorAll('image')].flatMap((art) => {
          const box = art.getBoundingClientRect();
          const isIn = box.left >= panel.left && box.right <= panel.right && box.top > panel.top;
          const isFree = captions.every(
            ({ left, right, top, bottom }) =>
              box.right < left || box.left > right || box.bottom < top || box.top > bottom
          );
          return box.width === 0 || (isIn && isFree) ? [] : [art.getAttribute('href')];
        });
      });
      expect(outside, `at ${width}px`).toEqual([]);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra, `at ${width}px`).toBeLessThanOrEqual(0);
    }
  });

  test('the visitor in the writing band never covers its title or button', async ({ page }) => {
    for (const width of [375, 640, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const band = page.getByRole('region', { name: 'Latest writing' });
      // The page shows one of them each day.
      for (const name of ['sweeper', 'snail', 'mail'] as const) {
        const covered = await band.evaluate(
          async (element, [file, w, h]) => {
            const image = element.querySelector<HTMLImageElement>('.tiptoe')!;
            image.loading = 'eager';
            image.width = w;
            image.height = h;
            image.src = `/images/story/${file}.avif`;
            await image.decode();
            // The start of the slide is the place nearest to the words.
            for (const slide of image.getAnimations()) {
              slide.pause();
              slide.currentTime = CSS.percent(0);
            }
            const art = image.getBoundingClientRect();
            return [...element.querySelectorAll('h2, .page-link')].some((item) => {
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
          },
          [name, ...ART_SIZES[name]] as const
        );
        expect(covered, `${name} at ${width}px`).toBe(false);
      }
    }
  });

  for (const forcedColors of ['none', 'active'] as const) {
    test(`keyboard focus shows on a post and moves nothing (forced colors: ${forcedColors})`, async ({ page }) => {
      await page.emulateMedia({ forcedColors, reducedMotion: 'reduce' });
      await page.goto('/blog');
      const link = page.locator('article[data-blog-post-id] a.slant').nth(1);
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
