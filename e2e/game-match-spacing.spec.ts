import { expect, test } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { previewPath } from '../src/features/dev-preview/config';

test.describe.configure({ mode: 'parallel' });
for (const [width, height] of [[320, 568], [390, 844]]) {
  for (const game of gameCatalog) {
    test(`${game.key}: one shared gap below match topbar ${width}`, async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      await page.goto(previewPath(game.key, 'ui-play', false));
      const stage = page.locator('[data-game-match-stage]');
      await expect(stage).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const geometry = await page.evaluate(() => {
        const topbar = document.querySelector('[data-game-match-topbar]')!.getBoundingClientRect();
        const stage = document.querySelector('[data-game-match-stage]')!;
        const content = stage.querySelector<HTMLElement>('[data-game-play-content]')!;
        const first = [...content.children].find(e => e.checkVisibility() && e.getBoundingClientRect().height > 0);
        return {
          gap: stage.getBoundingClientRect().top - topbar.bottom,
          paddingTop: getComputedStyle(content).paddingTop,
          firstTop: first?.getBoundingClientRect().top,
          contentTop: content.getBoundingClientRect().top,
          stageBottom: stage.getBoundingClientRect().bottom,
          overflowX: document.documentElement.scrollWidth - innerWidth,
          overflowY: document.documentElement.scrollHeight - innerHeight,
        };
      });
      await info.attach('spacing.json', { body: JSON.stringify(geometry), contentType: 'application/json' });
      expect(geometry.gap).toBe(height <= 640 ? 10 : 14);
      expect(geometry.paddingTop).toBe('0px');
      expect(geometry.stageBottom).toBeLessThanOrEqual(height + 1);
      expect(geometry.overflowX).toBeLessThanOrEqual(1);
      expect(geometry.overflowY).toBeLessThanOrEqual(1);
    });
  }
}

for (const [width, height] of [[767, 844], [768, 844], [1440, 900], [2560, 1440]]) {
  for (const game of ['acquire', 'carcassonne', 'catan'] as const) {
    test(`${game}: topbar gap boundary ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(previewPath(game, 'ui-play', false));
      await expect(page.locator('[data-game-match-stage]')).toBeVisible();
      const topbar = await page.locator('[data-game-match-topbar]').boundingBox();
      const stage = await page.locator('[data-game-match-stage]').boundingBox();
      expect(stage!.y - topbar!.y - topbar!.height).toBe(width < 768 ? 14 : 20);
      expect((await page.locator('[data-game-match-viewport]').boundingBox())!.width).toBeLessThanOrEqual(1700);
    });
  }
}
