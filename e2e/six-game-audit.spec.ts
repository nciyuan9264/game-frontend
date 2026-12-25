import { test, expect } from '@playwright/test';

const games = ['azul', 'catan', 'tickettoride', 'sevenwonders', 'yahtzee', 'carcassonne'];

for (const game of games) {
  test(`${game}: desktop guide keeps grid and themed tabs`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/__dev/game?game=${game}&scene=guide&controls=0`);
    const layout = page.locator('[data-game-public-page=guide]');
    await expect(layout).toBeVisible();
    expect(await layout.evaluate(n => getComputedStyle(n).display)).toBe('grid');
    const tab = page.getByRole('tab').first();
    expect(await tab.evaluate(n => getComputedStyle(n).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    expect(await tab.evaluate(n => getComputedStyle(n).borderTopStyle)).toBe('none');
    const before = await page.locator('h1').last().textContent();
    await page.getByRole('tab').nth(1).click();
    await expect(page.locator('h1').last()).not.toHaveText(before!);
    await expect(page.getByRole('button', { name: '下一步', exact: true })).toBeInViewport();
  });

  for (const width of [390, 320]) {
    test(`${game}: ${width}px room fits its scrollport`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
      await page.goto(`/__dev/game?game=${game}&scene=room-ready&controls=0`);
      const heading = page.locator('[data-game-room-heading]');
      await expect(heading).toBeVisible();
      const headerBox = await heading.boundingBox();
      expect(headerBox!.x + headerBox!.width).toBeLessThanOrEqual(width);
      const back = await heading.getByRole('button', { name: '离开当前房间' }).boundingBox();
      expect(back!.x).toBeGreaterThanOrEqual(14);
      const table = await page.locator('[data-game-mobile-room-table]').boundingBox();
      expect(table!.x + table!.width).toBeLessThanOrEqual(width);
      await expect(page.locator('[data-game-mobile-topbar-status]')).toBeInViewport();
    });
  }

  test(`${game}: desktop brand and preparation seat scale match Acquire`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/__dev/game?game=${game}&scene=room-ready&controls=0`);
    await expect(page.locator('[data-game-room-heading]')).toBeInViewport();
    await expect(page.locator('[data-game-shell-header]')).toHaveCount(0);
    const box = await page.locator('[data-game-room-seat-index]').first().boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(165);
    expect(box!.height).toBeGreaterThanOrEqual(126);
    await expect(page.locator('[data-game-room-actions]')).toBeInViewport();

  });

  for (const width of [390, 320]) {
    test(`${game}: ${width}px profile name uses shared scale`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
      await page.goto(`/__dev/game?game=${game}&scene=profile&controls=0`);
      expect(await page.locator('[data-game-public-mobile=profile] h1').evaluate(n => getComputedStyle(n).fontSize))
        .toBe(width === 320 ? '28px' : '32px');
    });
  }
}
