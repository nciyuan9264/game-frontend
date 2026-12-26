import { test, expect } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { installCompositionGame } from './helpers/game-composition';

test.describe.configure({ mode: 'parallel' });
const email = 'very.long.player.name.with.several.parts@gamebus.example.com';
for (const game of gameCatalog) {
  test(`${game.key}: email icon aligns with the first line across viewport sizes`, async ({ page }, info) => {
    await installCompositionGame(page, game.key);
    await page.route('**/auth/profile', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: {
      user_id: 'qa-profile', display_name: '测试玩家', email, avatar: '', roles: ['player'],
    } } }));
    for (const [width, height] of [[320, 568], [393, 844], [1440, 900]]) {
      await page.setViewportSize({ width, height }); await page.goto(`/game/${game.key}/me`);
      const row = page.locator('[data-game-profile-email]'); await expect(row).toHaveText(email); await page.evaluate(() => document.fonts.ready);
      const geometry = await row.evaluate(node => {
        const icon = node.querySelector('svg')!, text = node.querySelector('span')!, a = icon.getBoundingClientRect(), b = text.getBoundingClientRect();
        const style = getComputedStyle(text), root = getComputedStyle(node);
        return { display: root.display, font: parseFloat(style.fontSize), parentFont: parseFloat(root.fontSize),
          width: a.width, height: a.height, gap: b.left - a.right,
          centre: Math.abs(a.top + a.height / 2 - b.top - parseFloat(style.lineHeight) / 2),
          textRight: b.right, rowRight: node.getBoundingClientRect().right };
      });
      expect(geometry.display).toBe('flex'); expect(geometry.font).toBeGreaterThanOrEqual(12); expect(geometry.font).toBe(geometry.parentFont);
      expect(geometry.width).toBe(geometry.height); expect(geometry.centre).toBeLessThan(.6); expect(geometry.gap).toBeCloseTo(8, 0);
      expect(geometry.textRight).toBeLessThanOrEqual(geometry.rowRight + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      if (game.key === 'acquire') await page.screenshot({ path: info.outputPath(`profile-${width}.png`) });
    }
  });
  test(`${game.key}: preparation heading omits redundant status and keeps actions`, async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 844 });
    const gameFixture = await installCompositionGame(page, game.key); await page.goto(`/game/${game.key}/match?roomID=${gameFixture.roomID}`);
    const heading = page.locator('[data-game-room-heading]'); await expect(heading).toBeVisible();
    await expect(heading.locator('[data-game-mobile-topbar-status]')).toHaveCount(0);
    await expect(heading.getByText('准备中', { exact: true })).toHaveCount(0);
    await expect(page.locator('[data-game-room-actions]')).toBeInViewport();
    await heading.getByRole('button', { name: '房间设置', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: '关闭面板', exact: true }).click();
  });
}
for (const game of ['acquire', 'yahtzee']) {
  test(`${game}: email remains aligned when text enlarges`, async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 844 }); await installCompositionGame(page, game);
    await page.goto(`/game/${game}/me`); const row = page.locator('[data-game-profile-email]'); await expect(row).toBeVisible();
    await row.evaluate(node => { (node as HTMLElement).style.fontSize = '26px'; });
    const centres = await row.evaluate(node => { const icon = node.querySelector('svg')!.getBoundingClientRect(), text = node.querySelector('span')!, rect = text.getBoundingClientRect();
      return { icon: icon.top + icon.height / 2, text: rect.top + parseFloat(getComputedStyle(text).lineHeight) / 2, font: parseFloat(getComputedStyle(text).fontSize) }; });
    expect(centres.font).toBe(26); expect(Math.abs(centres.icon - centres.text)).toBeLessThan(.6);
  });
}
for (const [width, height] of [[393, 695], [1440, 900]]) {
  test(`Acquire ${width}: create dialog has no redundant room-code description`, async ({ page }, info) => {
    await page.setViewportSize({ width, height }); await installCompositionGame(page, 'acquire'); await page.goto('/game/acquire');
    await page.getByRole('button', { name: '创建房间', exact: true }).click(); const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
    await expect(dialog.getByText('选择公开范围，房间号将在创建后自动分配。', { exact: true })).toHaveCount(0);
    await dialog.getByRole('button', { name: /私密房间/ }).click(); await expect(dialog.getByRole('button', { name: /私密房间/ })).toHaveAttribute('aria-pressed', 'true');
    await page.screenshot({ path: info.outputPath('create.png') });
    await dialog.getByRole('button', { name: '取消', exact: true }).click(); await expect(dialog).toHaveCount(0);
  });
}
for (const [width, height] of [[320, 568], [393, 695], [390, 844], [1440, 900], [2560, 1440]]) {
  test(`Acquire ${width}×${height}: content gutter keeps all 108 parcels visible`, async ({ page }, info) => {
    await page.setViewportSize({ width, height }); const fixture = await installCompositionGame(page, 'acquire');
    await page.goto(`/game/acquire/match?roomID=${fixture.roomID}`); const room = page.locator('[data-game-room-page]'); await expect(room).toBeVisible();
    if (width >= 768) expect((await page.locator('[data-acquire-classic-stage] [data-game-room-seat-index]').first().boundingBox())!.width).toBe(165);
    if (width === 393) await page.screenshot({ path: info.outputPath('room.png') });
    fixture.startPlay(); await page.goto(`/game/acquire/match?roomID=${fixture.roomID}`); const root = page.locator('[data-game-play-content]'); await expect(root).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const top = await page.locator('[data-game-match-topbar]').boundingBox(), body = await root.boundingBox();
    expect(top!.width).toBeCloseTo(body!.width, 0); expect(top!.x).toBeCloseTo(body!.x, 0);
    const phase = await root.locator(':scope > *').first().boundingBox();
    expect(phase!.y - top!.y - top!.height).toBeCloseTo(width < 768 ? height <= 640 ? 10 : 14 : 18, 0);
    const gutter = await root.evaluate(node => ({ left: parseFloat(getComputedStyle(node).paddingLeft), right: parseFloat(getComputedStyle(node).paddingRight) }));
    expect(gutter.left).toBe(width < 768 ? 14 : 32); expect(gutter.right).toBe(gutter.left);
    const grid = page.getByRole('group', { name: '12 列 9 行，共 108 块地' }); await expect(grid.getByRole('button')).toHaveCount(108);
    await expect(grid.getByRole('button').first()).toBeInViewport({ ratio: 1 }); await expect(grid.getByRole('button').last()).toBeInViewport({ ratio: 1 });
    if (width < 768) {
      const market = await root.locator('section').filter({ has: page.getByRole('heading', { name: /公司行情/ }) }).boundingBox();
      const board = await grid.locator('..').boundingBox();
      if (width === 393 && height === 695) await expect(root.locator('section').filter({ has: page.getByRole('heading', { name: /公司行情/ }) }).locator('table')).toBeVisible();
      expect(market!.x - body!.x).toBeCloseTo(14, 0); expect(board!.x - body!.x).toBeCloseTo(14, 0);
      expect(body!.x + body!.width - market!.x - market!.width).toBeCloseTo(14, 0);
      expect(body!.x + body!.width - board!.x - board!.width).toBeCloseTo(14, 0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath('play.png') });
  });
}
