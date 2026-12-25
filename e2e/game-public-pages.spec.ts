import { test, expect } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { previewPath } from '../src/features/dev-preview/config';

test.describe.configure({ mode: 'parallel' });

const requested = process.env.GAME_UI_GAMES?.split(',');
const games = gameCatalog.filter(game => !requested || requested.includes(game.key));
const scenes = ['lobby', 'rankings', 'guide', 'profile', 'room-ready', 'room-empty'] as const;

test('Acquire company facts retain domain colors and open the price reference', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(previewPath('acquire', 'lobby', false));
  const facts = page.locator('[data-game-mobile-lobby-facts] button');
  await expect(facts).toHaveCount(7);
  const colors = await facts.locator('svg').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).color));
  expect(new Set(colors).size).toBe(7);
  await facts.first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

for (const width of [320, 1440]) {
  test(`Fugitive ranking notes and player detail remain available at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await page.goto(previewPath('fugitive', 'rankings', false));
    await page.getByRole('button', { name: '查看榜单说明' }).click();
    await expect(page.getByRole('dialog')).toContainText('三种榜单');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^查看 .+ 的战绩$/ }).first().click();
    await expect(page.getByRole('dialog')).toContainText('线上追逃记录');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

for (const [width, height] of [[320, 568], [1440, 900]]) {
  for (const game of games) {
    test(`${game.key}: shared public pages and waiting room at ${width}×${height}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height });
      const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
      for (const scene of scenes) {
        await page.goto(previewPath(game.key, scene, false));
        const room = scene.startsWith('room-');
        const root = page.locator(room ? '[data-game-room-page]' : `[data-game-public-page="${scene}"]`);
        await expect(root).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }));
        expect(dimensions.width, scene).toBeLessThanOrEqual(width + 1);
        expect(dimensions.height, scene).toBeLessThanOrEqual(height + 1);
        expect((await root.boundingBox())!.width).toBeLessThanOrEqual(1700);
        if (room) {
          await expect(page.locator('[data-game-room-heading]')).toHaveCount(1);
          expect(await page.locator('[data-game-room-heading]').evaluate(node => node.getBoundingClientRect().height)).toBe(width < 768 ? 57 : 72);
          const actions = page.locator('[data-game-room-actions]');
          const before = await actions.boundingBox();
          expect(before!.y + before!.height).toBeLessThanOrEqual(height + 1);
          await page.locator('[data-game-room-content]').evaluate(node => node.scrollTop = node.scrollHeight);
          expect(await actions.boundingBox()).toEqual(before);
          expect(await actions.locator('button').evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
          if(game.key==='acquire' && width>=768) await expect(page.locator('[data-acquire-classic-stage] [data-game-room-seat-index]')).toHaveCount(6);
          else { const seats = await page.locator('[data-game-room-seats]').evaluate(node => ({ count: node.children.length, declared: Number(node.getAttribute('data-seat-count')) })); expect(seats.count).toBe(seats.declared); }
          const invite = page.getByRole('button', { name: '邀请好友', exact: true });
          const inviteBounds = await invite.boundingBox();
          expect(inviteBounds!.y + inviteBounds!.height).toBeLessThanOrEqual((width < 768 ? 57 : 72) + 1);
          await invite.click(); await expect(page.getByRole('dialog')).toBeVisible();
          await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
          await expect(invite).toBeFocused();
        } else if (scene === 'lobby') {
          await expect(page.locator('[data-game-room-card]')).not.toHaveCount(0);
          expect(await page.locator('[data-game-room-card] h3').first().evaluate(node => getComputedStyle(node).fontSize)).toBe(width < 359 ? '19px' : width < 768 ? '21px' : width < 1440 ? '20px' : '23px');
          await page.getByRole('button', { name: /创建房间/ }).first().click();
          await expect(page.getByRole('dialog')).toBeVisible();
          await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
        } else if (scene === 'guide') {
          if (width >= 768) expect(await root.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(2);
          const panel = page.locator('[data-game-mobile-guide-panel]');
          const button = panel.locator('button').last(); const before = await button.boundingBox();
          expect(before!.y + before!.height).toBeLessThanOrEqual(height + 1);
          await page.locator('[data-game-mobile-scroll-owner="guide"]').evaluate(node => node.scrollTop = node.scrollHeight);
          expect(await button.boundingBox()).toEqual(before);
        } else if (scene === 'profile') {
          await expect(page.getByRole('link', { name: '编辑资料' })).toHaveAttribute('href', 'https://auth.gamebus.online/profile');
          const history = page.locator('[data-game-history-list] a,[data-game-history-list] button');
          await expect(history.first()).toBeAttached();
        }
        if (['acquire', 'yahtzee', 'warchest'].includes(game.key)) await page.screenshot({ path: testInfo.outputPath(`${scene}.png`) });
      }
      expect(errors).toEqual([]);
    });
  }
}

for (const [width, height] of [[768, 844], [2560, 1440]]) {
  for (const game of games.filter(game => ['acquire', 'yahtzee', 'warchest'].includes(game.key))) {
    test(`${game.key}: public templates stay bounded at ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      for (const scene of ['lobby', 'guide', 'room-ready'] as const) {
        await page.goto(previewPath(game.key, scene, false));
        const root = page.locator('[data-game-public-page],[data-game-room-page]'); await expect(root).toBeVisible();
        const bounds = await root.boundingBox(); expect(bounds!.width).toBeLessThanOrEqual(1700);
        if (scene === 'guide') expect(bounds!.height).toBeLessThanOrEqual(1000);
        expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(height + 1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
      }
    });
  }
}
