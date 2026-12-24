import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
  test(`Azul pages and authoritative draft at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const failures: string[] = [];
    page.on('pageerror', error => failures.push(error.message));
    await page.goto('/__dev/game?game=azul&scene=lobby&controls=0');
    await expect(page.getByRole('heading', { name: /一片花砖/ })).toBeVisible();
    const geometry = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width + 1);
    if (viewport.width < 768) {
      await expect(page.locator('[data-game-public-mobile="lobby"]')).toBeVisible();
      const header = await page.getByRole('banner').boundingBox();
      if (header) expect(header.height).toBeGreaterThanOrEqual(57);
    }
    await page.getByRole('button', { name: '创建房间', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await page.goto('/__dev/game?game=azul&scene=play&controls=0');
    await expect(page.getByRole('region', { name: '公共花砖来源' })).toBeVisible();
    if (viewport.width < 768) await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).first().click();
    await page.getByRole('button', { name: '放入第 3 行', exact: true }).click();
    await expect(page.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true })).toBeEnabled();
    const confirm = page.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true });
    expect((await confirm.boundingBox())?.height).toBeGreaterThanOrEqual(40);
    expect((await page.getByRole('button', { name: '放入第 3 行', exact: true }).boundingBox())?.height).toBeGreaterThanOrEqual(40);
    await page.screenshot({ path: `../.artifacts/azul/play-${viewport.width}.png` });
    await page.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true }).click();
    await expect(page.getByRole('button', { name: '等待下一手', exact: true })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(failures).toEqual([]);
  });
}

test('Azul public pages, preparation and results use platform routes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const scene of ['rankings', 'guide', 'profile', 'room-ready', 'result']) {
    await page.goto(`/__dev/game?game=azul&scene=${scene}&controls=0`);
    await expect(page.locator('[data-game-shell]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: `../.artifacts/azul/${scene}-390.png` });
  }
  await expect(page.getByRole('heading', { name: '这一局，你铺得刚刚好。' })).toBeVisible();
});
