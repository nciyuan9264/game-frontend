import { test, expect } from '@playwright/test';
import { installCompositionGame } from './helpers/game-composition';

test.describe.configure({ mode: 'parallel' });
for (const [width, height] of [[320, 568], [393, 695], [1440, 900]]) {
  test(`community icon is centred at ${width}×${height}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height }); await installCompositionGame(page, 'othello'); await page.goto('/');
    await page.locator('.site-header').getByRole('button', { name: '玩家社区', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '下一局，一起玩。', exact: true }); await expect(dialog).toBeVisible();
    const alignment = await dialog.locator('.community-icon').evaluate(node => {
      const a = node.getBoundingClientRect(), b = node.querySelector('svg')!.getBoundingClientRect();
      return { display: getComputedStyle(node).display, colour: getComputedStyle(node).color,
        x: Math.abs(a.x + a.width / 2 - b.x - b.width / 2), y: Math.abs(a.y + a.height / 2 - b.y - b.height / 2) };
    });
    expect(alignment.display).toBe('grid'); expect(alignment.colour).toBe('rgb(52, 68, 32)'); expect(alignment.x).toBeLessThan(.6); expect(alignment.y).toBeLessThan(.6);
    await page.screenshot({ path: info.outputPath('community.png') });
  });
}
for (const [width, height] of [[320, 568], [360, 640], [393, 695], [390, 844], [430, 932], [700, 844], [1024, 768], [1440, 900], [2560, 1440]]) {
  test(`Othello ${width}×${height}: both players and all 64 cells fit`, async ({ page }, info) => {
    await page.setViewportSize({ width, height }); const fixture = await installCompositionGame(page, 'othello'); fixture.startPlay();
    await page.goto(`/game/othello/match?roomID=${fixture.roomID}`);
    const board = page.getByRole('group', { name: '黑白棋棋盘，8 行 8 列。方向键移动，回车落子。', exact: true });
    await expect(board).toBeVisible(); await page.evaluate(() => document.fonts.ready); await expect(board.getByRole('button')).toHaveCount(64);
    await expect(page.getByTestId('cell-A1')).toBeInViewport({ ratio: 1 }); await expect(page.getByTestId('cell-H8')).toBeInViewport({ ratio: 1 });
    const frame = await board.locator('../..').boundingBox(), stage = await page.locator('[data-othello-board-stage]').boundingBox();
    expect(Math.abs(frame!.width - frame!.height)).toBeLessThan(1); expect(frame!.x).toBeGreaterThanOrEqual(stage!.x);
    expect(frame!.y).toBeGreaterThanOrEqual(stage!.y); expect(frame!.x + frame!.width).toBeLessThanOrEqual(stage!.x + stage!.width + 1);
    expect(frame!.y + frame!.height).toBeLessThanOrEqual(stage!.y + stage!.height + 1);
    if (width < 768) {
      const players = page.getByTestId('mobile-players'); await expect(players).toBeVisible();
      const a = await page.getByTestId('mobile-opponent').boundingBox(), b = await page.getByTestId('mobile-self').boundingBox();
      expect(Math.abs(a!.y - b!.y)).toBeLessThan(1); expect(Math.abs(a!.width - b!.width)).toBeLessThan(1);
      const turn = await page.getByTestId('turn-status').boundingBox(), arena = await page.locator('[data-othello-board-stage]').locator('..').boundingBox();
      expect(a!.y - turn!.y - turn!.height).toBeCloseTo(height <= 640 ? 10 : 14, 0);
      expect(arena!.y - a!.y - a!.height).toBeCloseTo(height <= 640 ? 10 : 14, 0);
      expect(frame!.width).toBeGreaterThanOrEqual(230);
      const dock = page.locator('[data-game-match-actions]'); await expect(dock).toBeInViewport({ ratio: 1 });
      for (const button of await dock.getByRole('button').all()) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      if (height <= 640) await expect(page.getByTestId('othello-position-analysis')).toBeHidden();
    }
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath('play.png') });
    await page.getByRole('button', { name: '放大棋盘', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '把注意力，留在棋盘。', exact: true }); await expect(dialog).toBeVisible();
    if (width < 768 && height <= 640) await expect(dialog.getByTestId('othello-position-analysis')).toBeVisible();
    await dialog.getByRole('button', { name: '关闭面板', exact: true }).click(); await expect(dialog).toHaveCount(0);
  });
}
