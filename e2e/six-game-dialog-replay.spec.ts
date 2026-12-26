import { expect, test, type Page } from '@playwright/test';
import { installSixGameReplay } from './helpers/six-game-replay';

test.describe.configure({ mode: 'parallel' });

const games = ['azul', 'catan', 'tickettoride', 'sevenwonders', 'yahtzee', 'carcassonne'];
const sizes = [[1440, 900], [1024, 768], [2560, 1440], [390, 844], [320, 568]];
async function checkDialog(page: Page, width: number, height: number) {
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await dialog.evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished.catch(() => undefined))));
  const box = await dialog.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(width < 768 ? width : 590);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(height + 1);
  const body = dialog.locator('[data-game-dialog-body]');
  expect(await body.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  for (const button of await dialog.locator('[data-game-dialog-footer] button').all()) await expect(button).toBeInViewport();
}

for (const game of games) for (const [width, height] of [[1440, 900], [390, 844], [320, 568]]) {
  test(`${game} ${width}: sharing and in-game dialogs keep readable content`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/__dev/game?game=${game}&scene=lobby&controls=0`);
    await page.getByRole('button', { name: '分享游戏', exact: true }).click();
    await checkDialog(page, width, height);
    await expect(page.getByRole('button', { name: '复制游戏链接', exact: true })).toBeInViewport();
    await page.getByRole('button', { name: '关闭', exact: true }).click();
    await page.goto(`/__dev/game?game=${game}&scene=play&controls=0`);
    await page.getByRole('button', { name: /规则|玩法|计分.*(?:参考|速查)/ }).first().click();
    await checkDialog(page, width, height);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    if (game === 'catan') {
      await page.getByRole('button', { name: /的公开信息/ }).nth(1).click();
      await checkDialog(page, width, height);
      const stats = page.locator('.ct-public-stats');
      expect(await stats.evaluate(node => getComputedStyle(node).display)).toBe('grid');
      await expect(stats.locator('dd')).toHaveCount(7);
      await expect(page.getByText('资源种类、发展卡内容与秘密胜利点只对本人可见。', { exact: true })).toBeVisible();
      await page.keyboard.press('Escape');
    }
  });
}

for (const game of games) for (const [width, height] of sizes) {
  test(`${game} ${width}: creation, start, settings, invite and removal content fits`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/__dev/game?game=${game}&scene=lobby&controls=0`);
    await page.getByRole('button', { name: '创建房间', exact: true }).click();
    await checkDialog(page, width, height);
    const choices = page.getByRole('group', { name: '房间公开范围' });
    expect(await choices.evaluate(node => getComputedStyle(node).display)).toBe('grid');
    await choices.getByRole('button', { name: /私密房间/ }).click();
    await expect(choices.getByRole('button', { name: /私密房间/ })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await page.goto(`/__dev/game?game=${game}&scene=room-ready&controls=0`);
    await page.getByRole('button', { name: /^开始/ }).click();
    await checkDialog(page, width, height);
    const players = page.locator('[data-game-room-start-players]');
    expect(await players.evaluate(node => getComputedStyle(node).display)).toBe('flex');
    expect(await page.locator('[data-game-room-start-facts]').evaluate(node => getComputedStyle(node).display)).toBe('grid');
    for (const player of await players.locator(':scope > span').all()) {
      const avatar = await player.locator(':scope > span').first().boundingBox();
      const name = await player.locator(':scope > b').boundingBox();
      expect(name!.y).toBeGreaterThanOrEqual(avatar!.y + avatar!.height);
      expect(await player.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    }
    await page.getByRole('button', { name: '再等一下', exact: true }).click();
    await page.getByRole('button', { name: '房间设置', exact: true }).click();
    await checkDialog(page, width, height);
    const settings = page.locator('[data-game-room-settings]');
    const visibility = settings.getByRole('switch', { name: '在大厅展示' });
    const initialVisibility = await visibility.getAttribute('aria-checked');
    await visibility.click();
    await expect(visibility).toHaveAttribute('aria-checked', initialVisibility === 'true' ? 'false' : 'true');
    await expect(settings.getByRole('status')).toContainText('更改已生效');
    await page.getByRole('button', { name: '完成', exact: true }).click();
    await page.getByRole('button', { name: '邀请好友', exact: true }).click();
    await checkDialog(page, width, height);
    await expect(page.getByLabel('分享房间号')).toHaveValue(`PREVIEW-${game.toUpperCase()}`);
    await page.keyboard.press('Escape');
    const remove = page.getByRole('button', { name: '管理席位 2', exact: true });
    await remove.click();
    await checkDialog(page, width, height);
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test(`${game} ${width}: replay has a bounded board and reachable navigation`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await installSixGameReplay(page, game);
    await page.goto(`/game/${game}/replay/1`);
    const slider = page.getByLabel('回放进度');
    await expect(slider).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const root = await page.locator('[data-game-replay-viewport]').boundingBox();
    expect(root!.width).toBeLessThanOrEqual(Math.min(width, 1700));
    expect(root!.height).toBeLessThanOrEqual(height);
    const stage = page.locator('[data-game-scroll-region=replay-content]');
    const stageBox = await stage.boundingBox();
    expect(stageBox!.height).toBeGreaterThan(100);
    expect(stageBox!.y + stageBox!.height).toBeLessThanOrEqual(height);
    if (game === 'catan' || game === 'tickettoride' || game === 'carcassonne') {
      const board = await stage.locator('.ct-board, .tr-map, .cc-map').boundingBox();
      expect(board!.height).toBeLessThanOrEqual(stageBox!.height + 1);
      if (game === 'catan') {
        const svg = await stage.locator('.ct-board > svg').boundingBox();
        expect(svg!.height).toBeLessThanOrEqual(stageBox!.height + 1);
        const group = await stage.locator('.ct-board > svg > g').evaluate(node => ({ matrix: node.getScreenCTM()?.a, box: node.getBBox().width }));
        expect((group.matrix ?? 0) * group.box).toBeLessThanOrEqual(stageBox!.height * 1.1);
      }
    }
    if (game === 'yahtzee') {
      const firstScore = await stage.locator('.yz-scorecard button').first().boundingBox();
      expect(firstScore!.height).toBeGreaterThanOrEqual(width < 768 ? 48 : 36);
      await stage.locator('.yz-scorecard button').last().scrollIntoViewIfNeeded();
      await expect(page.getByRole('button', { name: '下一手', exact: true })).toBeInViewport();
    }
    await expect(page.getByRole('button', { name: '下一手', exact: true })).toBeInViewport();
    await page.getByRole('button', { name: '下一手', exact: true }).click();
    await expect(slider).toHaveValue('1');
    await expect(page.getByRole('button', { name: '上一手', exact: true })).toBeInViewport();
    await page.getByRole('button', { name: '上一手', exact: true }).click();
    await expect(slider).toHaveValue('0');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}
