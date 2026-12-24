import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
  test(`Azul reward alignment and read-only board geometry at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/__dev/game?game=azul&scene=result&controls=0');
    const summary = page.locator('[data-game-final-result-summary]');
    await expect(summary.getByRole('heading', { name: '你的终局奖励' })).toBeVisible();
    await expect(summary.getByText('合计 +19 分', { exact: true })).toBeVisible();
    await expect(summary.locator('.az-final-score')).toHaveText('最终总分63分');
    await expect(summary.locator('dd')).toHaveCount(3);
    await page.evaluate(() => document.fonts.ready);
    const rewardGeometry = await summary.evaluate(element => {
      const rightEdges = [...element.querySelectorAll('dd')].map(value => { const rect = value.getBoundingClientRect(); return rect.right; });
      const labelEdges = [...element.querySelectorAll('dt')].map(value => value.getBoundingClientRect().left);
      return { scoreSpread: Math.max(...rightEdges) - Math.min(...rightEdges), labelSpread: Math.max(...labelEdges) - Math.min(...labelEdges), overflow: element.scrollWidth - element.clientWidth };
    });
    expect(rewardGeometry.scoreSpread).toBeLessThanOrEqual(.5);
    expect(rewardGeometry.labelSpread).toBeLessThanOrEqual(.5);
    expect(rewardGeometry.overflow).toBeLessThanOrEqual(1);
    if (viewport.width >= 768) {
      const columns = await page.locator('.az-result-content').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length);
      expect(columns).toBe(viewport.width <= 1180 ? 1 : 2);
      expect((await page.locator('.az-result-content').boundingBox())?.width).toBeLessThanOrEqual(1370);
    }
    await summary.scrollIntoViewIfNeeded();
    await page.screenshot({ path: test.info().outputPath(`results-${viewport.width}.png`) });
    await page.getByRole('button', { name: '查看作品墙面', exact: true }).click();
    const board = page.getByRole('region', { name: '你的花纹行与墙面' });
    await expect(board).toBeVisible();
    await board.scrollIntoViewIfNeeded();
    const geometry = await board.evaluate(element => {
      const rows = [...element.querySelectorAll<HTMLButtonElement>('.az-pattern-row')].map(row => {
        const rect = row.getBoundingClientRect();
        const tiles = [...row.querySelectorAll('.az-tile')].map(tile => tile.getBoundingClientRect());
        const number = row.querySelector('b')!.getBoundingClientRect();
        const css = getComputedStyle(row);
        return { leftInset: number.left - rect.left, rightInset: rect.right - tiles[tiles.length - 1].right, height: rect.height, opacity: css.opacity };
      });
      const tiles = [...element.querySelectorAll('.az-board-row .az-tile')].map(tile => { const rect = tile.getBoundingClientRect(); return { width: rect.width, height: rect.height }; });
      return { rows, tiles, overflow: element.scrollWidth - element.clientWidth };
    });
    expect(geometry.overflow).toBeLessThanOrEqual(1);
    for (const row of geometry.rows) {
      expect(row.leftInset).toBeGreaterThanOrEqual(6);
      expect(row.rightInset).toBeGreaterThanOrEqual(6);
      expect(row.opacity).toBe('1');
      if (viewport.width < 768) expect(row.height).toBeGreaterThanOrEqual(40);
    }
    expect(Math.max(...geometry.tiles.map(tile => tile.width)) - Math.min(...geometry.tiles.map(tile => tile.width))).toBeLessThanOrEqual(.5);
    for (const tile of geometry.tiles) expect(Math.abs(tile.width - tile.height)).toBeLessThanOrEqual(.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: test.info().outputPath(`board-${viewport.width}.png`) });
    expect(errors).toEqual([]);
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }]) {
  test(`Azul inspected artwork fits its dialog at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/__dev/game?game=azul&scene=play&controls=0');
    await page.locator('.az-player-strip > button').first().click();
    const dialog = page.getByRole('dialog', { name: '同桌的作品' });
    const board = dialog.locator('.az-player-board');
    await expect(board).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const geometry = await board.evaluate(element => {
      const row = [...element.querySelectorAll('.az-pattern-row')].at(-1)!;
      const rect = row.getBoundingClientRect();
      const cells = [...row.querySelectorAll('.az-tile')];
      const last = cells.at(-1)!.getBoundingClientRect();
      const tiles = [...element.querySelectorAll('.az-board-row .az-tile')].map(tile => tile.getBoundingClientRect().width);
      return { rightInset: rect.right - last.right, spread: Math.max(...tiles) - Math.min(...tiles), overflow: element.scrollWidth - element.clientWidth, opacity: getComputedStyle(row).opacity };
    });
    expect(geometry.rightInset).toBeGreaterThanOrEqual(6);
    expect(geometry.spread).toBeLessThanOrEqual(.5);
    expect(geometry.overflow).toBeLessThanOrEqual(1);
    expect(geometry.opacity).toBe('1');
    expect(await dialog.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: test.info().outputPath(`board-dialog-${viewport.width}.png`) });
  });
}
