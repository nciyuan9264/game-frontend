import { expect, test, type Page } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';

async function holdRooms(page: Page) {
  let release = () => {};
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/pam-api/platform/auth/profile', route => route.fulfill({
    json: { status_code: 0, message: 'ok', data: {
      user_id: 'loading-audit', display_name: '加载检查玩家', avatar: '', roles: [],
    } },
  }));
  await page.route('**/pam-api/platform/auth/acquisition-survey', route => route.fulfill({
    json: { status_code: 200, message: 'ok', data: { completed: true, options: [] } },
  }));
  await page.route('**/pam-api/platform/history/stats?**', route => route.fulfill({
    json: { status_code: 0, message: 'ok', data: {
      totalGames: 0, wins: 0, winRate: 0, avgScore: 0, gamesByRole: {}, winsByRole: {},
    } },
  }));
  await page.route('**/pam-api/platform/rooms?**', async route => {
    await gate;
    await route.fulfill({ json: { status_code: 0, message: 'ok', data: { rooms: [] } } });
  });
  return release;
}

async function chromeGeometry(page: Page) {
  const navigation = page.locator('[data-game-shell-mobile-navigation]');
  const boxes = await navigation.locator('a').evaluateAll(nodes => nodes.map(node => {
    const { x, y, width, height } = node.getBoundingClientRect();
    return { x, y, width, height };
  }));
  const bounds = await navigation.boundingBox();
  expect(bounds).not.toBeNull();
  expect(boxes).toHaveLength(4);
  for (let index = 0; index < boxes.length; index++) {
    expect(Math.abs(boxes[index].y - boxes[0].y)).toBeLessThanOrEqual(1);
    expect(boxes[index].height).toBeGreaterThanOrEqual(44);
    if (index) expect(boxes[index].x).toBeGreaterThanOrEqual(boxes[index - 1].x + boxes[index - 1].width - 1);
  }
  expect(Math.abs(bounds!.y + bounds!.height - (await page.evaluate(() => innerHeight)))).toBeLessThanOrEqual(1);
  return bounds!;
}

const requested = process.env.GAME_UI_GAMES?.split(',');
const games = gameCatalog.filter(game => !requested || requested.includes(game.key));
const viewports = process.env.GAME_UI_VIEWPORTS
  ? process.env.GAME_UI_VIEWPORTS.split(',').map(value => value.split('x').map(Number))
  : [[390, 844], [1440, 900]];
for (const [width, height] of viewports) {
  for (const game of games) {
    test(`${game.key}: home to lobby loading at ${width}×${height}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height });
      const release = await holdRooms(page);
      const loading = page.locator(`[data-game-loading="${game.key}"]`);
      try {
        await page.goto('/');
        await page.locator(`[data-game-id="${game.key}"]`).click();
        await page.getByRole('dialog').getByRole('link', { name: `进入${game.title}大厅`, exact: true }).click();
        await expect(loading).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        const content = page.locator('[data-game-shell-content]');
        const layout = await loading.evaluate(node => {
          const parent = node.parentElement!;
          const box = node.getBoundingClientRect(), outer = parent.getBoundingClientRect();
          const style = getComputedStyle(parent);
          return {
            top: box.top, bottom: box.bottom, left: box.left, right: box.right,
            expectedTop: outer.top + parseFloat(style.paddingTop),
            expectedBottom: outer.bottom - parseFloat(style.paddingBottom),
            documentWidth: document.documentElement.scrollWidth,
            documentHeight: document.documentElement.scrollHeight,
          };
        });
        await expect(content).toBeVisible();
        expect(Math.abs(layout.top - layout.expectedTop)).toBeLessThanOrEqual(1);
        expect(Math.abs(layout.bottom - layout.expectedBottom)).toBeLessThanOrEqual(1);
        expect(layout.left).toBeGreaterThanOrEqual(0);
        expect(layout.right).toBeLessThanOrEqual(width);
        expect(layout.documentWidth).toBeLessThanOrEqual(width + 1);
        expect(layout.documentHeight).toBeLessThanOrEqual(height + 1);
        const header = await page.locator('[data-game-shell-header]').boundingBox();
        const nav = width < 768 ? await chromeGeometry(page) : undefined;
        await testInfo.attach('loading-layout.json', {
          body: JSON.stringify({ width, height, layout, header, nav }, null, 2),
          contentType: 'application/json',
        });
        if (game.key === 'fugitive') await page.screenshot({ path: testInfo.outputPath('lobby-loading.png') });
        release();
        await expect(loading).toBeHidden();
        await expect(page.locator('[data-game-public-page="lobby"]')).toBeVisible();
        expect(await page.locator('[data-game-shell-header]').boundingBox()).toEqual(header);
        if (nav) expect(await chromeGeometry(page)).toEqual(nav);
        if (game.key === 'fugitive') await page.screenshot({ path: testInfo.outputPath('lobby-ready.png') });
      } finally {
        release();
      }
    });
  }
}
