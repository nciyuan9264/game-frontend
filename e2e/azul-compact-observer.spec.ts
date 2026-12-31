import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import type { GameSnapshot } from '../src/features/azul/model/session';

type Packet = { roomID: string; matchID: string; seq: number; view: { azul: GameSnapshot } };
const fixtures = {
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-observer.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-motion.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-round-flow.json', import.meta.url), 'utf8')),
} as Record<string, Packet>;
async function install(page: Page, initial = '4_initial') {
  const p = fixtures[initial], v = p.view.azul;
  let socket: { send: (message: string) => void } | undefined;
  await page.route('**/pam-api/**', route => {
    const data = route.request().url().includes('/auth/profile')
      ? { user_id: v.playerId, display_name: '你', avatar: '', roles: ['player'] }
      : { roomID: p.roomID, gameType: 'azul', ownerPlayerID: v.ownerID, maxPlayers: 4, status: 'playing', visibility: 'private', currentMatchID: p.matchID,
        players: Object.values(v.roomData.players), metrics: { azul: { progressCurrent: 0, progressTotal: 0 } } };
    return route.fulfill({ json: { status_code: 0, message: 'ok', data } });
  });
  await page.routeWebSocket('**/ws?**', ws => { socket = ws; ws.send(JSON.stringify(p)); });
  await page.goto(`/game/azul/match?roomID=${p.roomID}`);
  await expect(page.locator('[data-game-match-topbar]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return (key: string) => socket!.send(JSON.stringify(fixtures[key]));
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test('Azul player strip and inline artwork remain stable at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport); await install(page);
    const rail = page.locator('[data-game-scroll-region="azul-players"]'), table = page.locator('.az-table-layout');
    const before = await table.boundingBox();
    const ys = await rail.locator('button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
    expect(Math.max(...ys) - Math.min(...ys)).toBe(0);
    const ids = fixtures['4_initial'].view.azul.roomData.playerOrder;
    for (const id of ids) {
      await rail.locator('[data-azul-player="' + id + '"]').click();
      await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', id);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(await table.boundingBox()).toEqual(before);
    }
    if (viewport.width < 768) {
      expect(await rail.evaluate(node => node.scrollWidth - node.clientWidth)).toBeGreaterThan(100);
      const left = await rail.evaluate(node => node.scrollLeft); await rail.focus(); await page.keyboard.press('ArrowLeft');
      await expect.poll(() => rail.evaluate(node => node.scrollLeft)).toBeLessThan(left);
    }
    await page.screenshot({ path: test.info().outputPath('players.png') });
  });

  test('Azul selection summary and primary action keep a fixed frame at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport); await install(page);
    const table = page.locator('.az-table-layout'), footer = page.locator('[data-game-board-actions]');
    const before = { table: await table.boundingBox(), footer: await footer.boundingBox() };
    await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).click();
    const summary = page.locator('.az-placement-summary'), samples = [];
    for (const label of ['放入第 2 行', '放入第 1 行', '全部放入地板行', '放入第 4 行']) {
      await page.getByRole('button', { name: label, exact: true }).click();
      await expect(summary).toContainText('蓝砖 ×2'); samples.push(await summary.boundingBox());
      expect(await table.boundingBox()).toEqual(before.table); expect(await footer.boundingBox()).toEqual(before.footer);
    }
    expect(Math.max(...samples.map(box => box!.height)) - Math.min(...samples.map(box => box!.height))).toBeLessThanOrEqual(1);
    await writeFile(test.info().outputPath('summary-geometry.json'), JSON.stringify(samples));
    await page.getByRole('button', { name: '重选花砖' }).click();
    expect(await table.boundingBox()).toEqual(before.table); expect(await footer.boundingBox()).toEqual(before.footer);
    await expect(page.getByRole('button', { name: '先选择一组花砖' })).toBeDisabled();
  });
}

test('Azul automatic following defaults on and the explicit setting survives reload', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const send = await install(page);
  await page.getByRole('button', { name: '显示设置', exact: true }).click();
  const setting = page.getByRole('switch', { name: '自动查看对手作品' });
  await expect(setting).toBeChecked(); await setting.uncheck();
  await page.getByRole('button', { name: '关闭面板', exact: true }).click();
  send('4_move_1');
  await expect(page.locator('[data-azul-player="' + fixtures['4_move_1'].view.azul.roomData.currentPlayer + '"]')).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', fixtures['4_initial'].view.azul.playerId);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload(); await expect(page.locator('.az-player-board')).toBeVisible();
  await page.getByRole('button', { name: '显示设置', exact: true }).click();
  await expect(setting).not.toBeChecked(); await setting.check();
  await page.reload(); await expect(page.locator('.az-player-board')).toBeVisible();
  await page.getByRole('button', { name: '显示设置', exact: true }).click();
  await expect(setting).toBeChecked();
});

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test('Azul inspected artwork remains readable without a dialog at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport); await install(page, '4_move_2');
    await page.getByRole('button', { name: '查看阿禾的墙面', exact: true }).click();
    const board = page.locator('.az-player-board');
    await expect(board.locator('.az-pattern-row')).toHaveCount(5);
    await expect(board.locator('.az-wall-row .az-tile')).toHaveCount(25);
    expect(await board.locator('.az-pattern-row').first().evaluate(node => getComputedStyle(node).opacity)).toBe('1');
    await expect(board.getByRole('heading')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.screenshot({ path: test.info().outputPath('inspected-artwork.png') });
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test('Azul own artwork and score survive inspecting another player at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport); await install(page, '4_next_round');
    const data = fixtures['4_next_round'].view.azul;
    await page.locator('[data-azul-player="' + data.playerId + '"]').click();
    const own = page.locator('.az-player-board'), footer = page.locator('[data-game-board-actions]');
    await expect(page.locator('.az-player-strip [data-azul-score-player="' + data.playerId + '"]')).toContainText(String(data.playerData[data.playerId].score));
    const state = () => own.evaluate(node => [...node.querySelectorAll('.az-pattern-row .az-tile,.az-wall-row .az-tile,.az-floor .az-tile')].map(tile => tile.className));
    const before = await state(), frame = await footer.boundingBox();
    await page.locator('.az-player-strip > button').nth(1).click();
    await page.locator('[data-azul-player="' + data.playerId + '"]').click();
    expect(await state()).toEqual(before); expect(await footer.boundingBox()).toEqual(frame);
    await expect(own.locator('.az-floor')).toBeInViewport();
    await expect(page.locator('.az-source-panel')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

test('Azul manual own artwork stays selected across turns when automatic following is disabled', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('azul-auto-observe', '0'));
  await page.setViewportSize({ width: 390, height: 844 }); const send = await install(page);
  await page.locator('.az-player-strip > button').first().click();
  send('4_move_1');
  const action = fixtures['4_move_1'].view.azul.roomData.lastAction!;
  const row = page.locator('[data-azul-pattern-row="' + action.row + '"] .az-tile:not(.az-tile-blank)');
  await expect(row).toHaveCount(action.placed); await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  send('4_move_2');
  await expect(page.locator('[data-azul-player="' + fixtures['4_move_2'].view.azul.roomData.currentPlayer + '"]')).toHaveAttribute('aria-current', 'true');
  await expect(row).toHaveCount(action.placed); await expect(page.getByRole('dialog')).toHaveCount(0);
});
