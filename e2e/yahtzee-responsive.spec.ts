import { test, expect } from '@playwright/test';
import { previewPath } from '../src/features/dev-preview/config';
const viewports = [[1440, 900], [1024, 768], [2560, 1440], [390, 844], [360, 800], [320, 568], [700, 844], [767, 844], [768, 844]];
for (const [width, height] of viewports) {
  test(`Yahtzee ${width}×${height}: public pages and dice table`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    for (const scene of ['lobby', 'rankings', 'guide', 'profile', 'room-empty', 'room-ready', 'room-ai', 'play', 'roll', 'result'] as const) {
      await page.goto(previewPath('yahtzee', scene, false));
      await page.waitForURL(url => url.pathname.startsWith('/game/yahtzee'));
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('.yahtzee-root')).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      if (scene === 'roll') {
        await expect(page.getByTestId('die-0')).toBeVisible();
        const confirmation = page.locator('[data-game-match-actions]'); const before = await confirmation.boundingBox();
        expect(before!.y + before!.height).toBeLessThanOrEqual(height + 1);
        await page.locator('.yz-score-scroll').evaluate(node => { node.scrollTop = node.scrollHeight; });
        expect(await confirmation.boundingBox()).toEqual(before);
        if (width < 768) {
          expect(await page.getByTestId('die-0').evaluate(node => node.getBoundingClientRect().width)).toBeGreaterThanOrEqual(44);
          expect(await page.getByTestId('confirm-score').evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
        } else {
          const ratios = await page.locator('.yz-players .yz-avatar').evaluateAll(nodes => nodes.map(node => Math.abs(node.getBoundingClientRect().width - node.getBoundingClientRect().height)));
          expect(ratios.every(delta => delta < .1)).toBe(true);
        }
      }
      if ([390, 320, 1440].includes(width)) await page.screenshot({ path: `../.artifacts/yahtzee/verified-${scene}-${width}.png` });
    }
    expect(errors).toEqual([]);
  });
}
for (const [width, height] of [[390, 844], [360, 800], [320, 568]]) {
  test(`Yahtzee lobby matches Acquire geometry at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const read = () => page.locator('[data-game-mobile-lobby-hero]').evaluate(node => ({ height: node.getBoundingClientRect().height, padding: getComputedStyle(node).padding, radius: getComputedStyle(node).borderRadius, font: getComputedStyle(node.querySelector('h1')!).fontSize }));
    await page.goto(previewPath('acquire', 'lobby', false)); await page.waitForURL(url => url.pathname === '/game/acquire'); const baseline = await read();
    await page.goto(previewPath('yahtzee', 'lobby', false)); await page.waitForURL(url => url.pathname === '/game/yahtzee'); expect(await read()).toEqual(baseline);
  });
}
test('Yahtzee short screen keeps guide actions and zero-score cancellation reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(previewPath('yahtzee', 'guide', false));
  for (const name of ['掷骰', '计分', '奖励', '五同', '取舍']) {
    await page.getByRole('tab', { name, exact: true }).click();
    const action = await page.getByRole('button', { name: /下一步|创建房间/, exact: true }).boundingBox();
    expect(action!.y + action!.height).toBeLessThanOrEqual(568);
  }
  await page.goto(previewPath('yahtzee', 'roll', false));
  await page.getByRole('tab', { name: '组合区 7 项', exact: true }).click();
  await page.getByTestId('score-yahtzee').filter({ visible: true }).click();
  await page.getByTestId('confirm-score').click();
  await expect(page.getByRole('dialog')).toContainText('记为 0 分');
  await page.getByRole('button', { name: '再想一下', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('confirm-score')).toBeEnabled();
});
