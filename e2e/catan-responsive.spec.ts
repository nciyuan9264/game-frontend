import { expect, test } from '@playwright/test';
for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 360, height: 800 }, { width: 320, height: 568 }]) {
  test(`Catan public pages and island geometry at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const scene of ['lobby', 'rankings', 'guide', 'profile', 'room-ready', 'play', 'opening', 'result']) {
      await page.goto(`/__dev/game?game=catan&scene=${scene}&controls=0`);
      await expect(page.locator('[data-game-shell]')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
      if (scene === 'lobby') {
        await expect(page.getByRole('heading', { name: /从一座村庄/ })).toBeVisible();
        await page.getByRole('button', { name: '创建房间', exact: true }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.getByRole('button', { name: '取消', exact: true }).click();
      }
      if (scene === 'play' || scene === 'opening') {
        await expect(page.getByRole('group', { name: '卡坦岛棋盘，19 个六边形地形' })).toBeVisible();
        const board = await page.locator('.ct-board').boundingBox();
        expect(board?.height).toBeGreaterThanOrEqual(viewport.height <= 640 ? 150 : 200);
        if (scene === 'opening') {
          await page.getByRole('button', { name: '选择候选 A', exact: true }).click();
          const confirm = page.getByRole('button', { name: '确认放置村庄', exact: true });
          await expect(confirm).toBeEnabled();
          expect((await confirm.boundingBox())?.height).toBeGreaterThanOrEqual(44);
          await expect(confirm).toBeInViewport();
        }
      }
      await page.screenshot({ path: `../.artifacts/catan/implemented-${scene}-${viewport.width}.png` });
    }
    expect(errors).toEqual([]);
  });
}

test('Catan mobile public proportions match the actual Acquire shell', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const measure = async (game: string) => {
    await page.goto(`/__dev/game?game=${game}&scene=lobby&controls=0`);
    await expect(page.getByRole('button', { name: '创建房间', exact: true })).toBeVisible();
    return page.evaluate(() => {
      const read = (selector: string) => { const el = document.querySelector(selector)!; const box = el.getBoundingClientRect(), css = getComputedStyle(el); return { width: box.width, height: box.height, padding: css.padding, font: css.fontSize, radius: css.borderRadius }; };
      return { header: read('[data-game-shell-header]'), hero: read('[data-game-mobile-lobby-hero]'), title: read('[data-game-mobile-lobby-hero] h1') };
    });
  };
  const acquire = await measure('acquire'), catan = await measure('catan');
  expect(catan.header.height).toEqual(acquire.header.height);
  expect(catan.hero).toEqual(acquire.hero);
  expect(catan.title.font).toEqual(acquire.title.font);
  await expect(page.locator('.system-bar')).toHaveCount(0);
});

test('Catan discard and development confirmations remain visible on a short phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/__dev/game?game=catan&scene=discard&controls=0');
  await expect(page.getByRole('dialog', { name: '先放下一半，再往前走。' })).toBeVisible();
  const confirm = page.getByRole('button', { name: /确认弃掉 7 张资源/ });
  await expect(confirm).toBeInViewport();
  await expect(confirm).toBeDisabled();
  await page.screenshot({ path: '../.artifacts/catan/implemented-discard-320.png' });
  await page.goto('/__dev/game?game=catan&scene=development&controls=0');
  await page.getByRole('button', { name: '发展卡', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: '打出丰收', exact: true }).click();
  await expect(page.getByRole('button', { name: '确认打出丰收', exact: true })).toBeInViewport();
  await page.screenshot({ path: '../.artifacts/catan/implemented-development-320.png' });
});

test('Catan public materialized replay uses the same read-only board', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/game/catan/replay/1?__preview=1&game=catan&scene=play&controls=0');
  await expect(page.getByRole('group', { name: '卡坦岛棋盘，19 个六边形地形' })).toBeVisible();
  await expect(page.getByRole('button', { name: '下一手', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: '下一手', exact: true }).click();
  await expect(page.getByRole('heading', { name: '最终结果', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '确认建造道路', exact: true })).toHaveCount(0);
  await page.screenshot({ path: '../.artifacts/catan/implemented-replay-390.png' });
});
