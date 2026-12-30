import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/azul/model/session';

type Packet = { roomID: string; matchID: string; seq: number; view: { azul: GameSnapshot } };
const fixtures = JSON.parse(readFileSync(new URL('./fixtures/azul-round-flow.json', import.meta.url), 'utf8')) as Record<string, Packet>;
async function install(page: Page, initial: string, observe = true) {
  const p = fixtures[initial], v = p.view.azul;
  if (observe) await page.addInitScript(() => localStorage.setItem('azul-auto-observe', '1'));
  let socket: { send: (message: string) => void } | undefined;
  const commands: string[] = [];
  await page.route('**/pam-api/**', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: route.request().url().includes('/auth/profile')
    ? { user_id: v.playerId, display_name: '你', avatar: '', roles: ['player'] }
    : { roomID: p.roomID, gameType: 'azul', ownerPlayerID: v.ownerID, maxPlayers: 4, status: 'playing', visibility: 'private', currentMatchID: p.matchID,
      players: Object.values(v.roomData.players), metrics: { azul: { progressCurrent: 0, progressTotal: 0 } } } } }));
  await page.routeWebSocket(() => true, async ws => { socket = ws; ws.onMessage(message => commands.push(String(message))); await new Promise(resolve => setTimeout(resolve, 100)); ws.send(JSON.stringify(p)); });
  await page.goto(`/game/azul/match?roomID=${p.roomID}`); await expect(page.locator('[data-game-match-topbar]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return { commands, send: (key: string) => socket!.send(JSON.stringify(fixtures[key])) };
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test('Azul AI pick and placement use one stable inline artwork at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport); const stream = await install(page, 'ai_move_1');
    const wrapper = page.locator('[data-azul-viewed-player]'), board = page.locator('.az-player-board');
    const element = (await board.elementHandle())!, before = (await board.boundingBox())!;
    stream.send('ai_move_2');
    const actor = fixtures.ai_move_2.view.azul.roomData.lastAction!.playerID;
    await expect(wrapper).toHaveAttribute('data-azul-viewed-player', actor);
    const canvas = page.locator('canvas[data-azul-motion="take"]');
    await expect(canvas).toHaveAttribute('data-painted', 'true');
    await expect(wrapper).toHaveAttribute('data-azul-take-stage', 'placing');
    await expect(wrapper).toHaveAttribute('data-azul-take-stage', 'landed');
    await expect(canvas).toHaveCount(0);
    expect(await element.evaluate(node => node.isConnected)).toBe(true);
    stream.send('ai_move_3');
    await expect(wrapper).toHaveAttribute('data-azul-viewed-player', fixtures.ai_move_3.view.azul.roomData.lastAction!.playerID);
    const after = (await board.boundingBox())!;
    for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(after[key] - before[key])).toBeLessThanOrEqual(1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.screenshot({ path: test.info().outputPath('ai-inline-placement.png') });
  });
}

test('Azul last AI placement precedes the wall-first round review', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, 'ai_before_settlement');
  stream.send('ai_settled');
  await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', fixtures.ai_settled.view.azul.roomData.lastAction!.playerID);
  await expect(page.locator('canvas[data-azul-motion="take"]')).toHaveAttribute('data-painted', 'true');
  await expect(page.getByRole('heading', { name: '轮末上墙 · 计分账本' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '轮末上墙 · 计分账本' })).toBeVisible();
  const board = await page.locator('.az-player-board').boundingBox(), ledger = await page.locator('.az-round-results').boundingBox();
  expect(board!.y).toBeLessThan(ledger!.y);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('[data-game-match-topbar]').getByRole('timer')).toHaveCount(0);
});

test('Azul waits for both humans and excludes AI from round confirmation', async ({ page, context }) => {
  const other = await context.newPage(); await page.setViewportSize({ width: 390, height: 844 }); await other.setViewportSize({ width: 390, height: 844 });
  const first = await install(page, 'ready_1_before', false), second = await install(other, 'ready_2_before', false);
  for (const current of [page, other]) {
    await expect(current.locator('.az-round-confirm-progress')).toHaveText('真人确认 0/2');
    await expect(current.locator('[data-game-match-topbar]').getByRole('timer')).toHaveCount(0);
    await expect(current.getByRole('button', { name: '开始下一轮', exact: true })).toBeEnabled();
  }
  await page.getByRole('button', { name: '开始下一轮', exact: true }).click();
  await expect.poll(() => first.commands.filter(message => message.includes('game_next_round')).length).toBe(1);
  first.send('ready_1_one'); second.send('ready_2_one');
  await expect(page.getByRole('button', { name: '已确认，等待同桌', exact: true })).toBeDisabled();
  await expect(other.getByRole('button', { name: '开始下一轮', exact: true })).toBeEnabled();
  for (const current of [page, other]) { await expect(current.locator('.az-round-confirm-progress')).toHaveText('真人确认 1/2'); await expect(current.locator('[data-game-match-topbar]')).toContainText('第 1 轮'); }
  await other.getByRole('button', { name: '开始下一轮', exact: true }).click();
  await expect.poll(() => second.commands.filter(message => message.includes('game_next_round')).length).toBe(1);
  first.send('ready_1_next'); second.send('ready_2_next');
  for (const current of [page, other]) { await expect(current.locator('[data-game-match-topbar]')).toContainText('第 2 轮'); await expect(current.locator('.az-round-review')).toHaveCount(0); }
  await other.close();
});
