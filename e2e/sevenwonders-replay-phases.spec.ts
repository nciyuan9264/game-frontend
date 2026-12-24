import { expect, test } from '@playwright/test';
import { installSixGameReplay } from './helpers/six-game-replay';

test.describe.configure({ mode: 'parallel' });
for (const [scene, label] of [['draft', '奇迹选秀回放'], ['progress', '进步标记回放'], ['starter', '时代先手回放'], ['resolve_wonder', '奇迹效果回放'], ['result', '对局结束回放'], ['waiting', '等待开局回放']]) {
  for (const [width, height] of [[1440, 900], [390, 844], [320, 568]]) {
    test(`Seven Wonders ${width}: ${scene} replay shows the current decision`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await installSixGameReplay(page, 'sevenwonders', scene);
      await page.goto('/game/sevenwonders/replay/1');
      const stage = page.getByRole('region', { name: label, exact: true });
      await expect(stage).toBeVisible();
      if (scene === 'draft') expect(await stage.locator('.sw-wonder').count()).toBeGreaterThan(0);
      if (scene === 'progress') expect(await stage.locator('.sw-medallion').count()).toBeGreaterThan(0);
      if (scene === 'resolve_wonder') expect(await stage.locator('.sw-building').count()).toBeGreaterThan(0);
      if (scene === 'result') await expect(stage.getByRole('heading', { name: '文明对决结束', exact: true })).toBeVisible();
      expect(await stage.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
      await expect(page.getByRole('button', { name: '下一手', exact: true })).toBeInViewport();
      await page.getByRole('button', { name: '下一手', exact: true }).click();
      await expect(page.getByLabel('回放进度')).toHaveValue('1');
      await expect(page.getByRole('region', { name: '对局结束回放', exact: true })).toBeVisible();
      await page.getByRole('button', { name: '上一手', exact: true }).click();
      await expect(page.getByLabel('回放进度')).toHaveValue('0');
      await expect(stage).toBeVisible();
    });
  }
}
