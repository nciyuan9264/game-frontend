import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/azul/model/session';

type Packet = { schemaVersion: number; type: string; roomID: string; matchID: string; seq: number; view: { azul: GameSnapshot } };
const fixtures = JSON.parse(readFileSync(new URL('./fixtures/azul-observer.json', import.meta.url), 'utf8')) as Record<string, Packet>;
async function scene(page: Page, key = '4_initial') {
  await page.addInitScript(() => localStorage.setItem('azul-auto-observe', '1'));
  let socket: { send: (data: string) => void } | undefined;
  await page.route('**/pam-api/**', route => {
    const p = fixtures[key]; const v = p.view.azul;
    const data = route.request().url().includes('/auth/profile') ? { user_id: v.playerId, display_name: '你', avatar: '', roles: ['player'] } : { roomID: p.roomID, gameType: 'azul', ownerPlayerID: v.playerId, maxPlayers: 4, status: 'playing', visibility: 'private', currentMatchID: p.matchID, players: Object.values(v.roomData.players), metrics: { azul: { progressCurrent: 0, progressTotal: 0 } } };
    return route.fulfill({ json: { status_code: 0, message: 'ok', data } });
  });
  await page.routeWebSocket(() => true, async ws => {
    socket = ws; await new Promise(resolve => setTimeout(resolve, 100)); ws.send(JSON.stringify(fixtures[key]));
  });
  await page.goto(`/game/azul/match?roomID=${fixtures[key].roomID}`);
  await expect(page.locator('[data-game-match-topbar]')).toBeVisible();
  return (nextKey: string, extraSeq = 0) => socket!.send(JSON.stringify({ ...fixtures[nextKey], seq: fixtures[nextKey].seq + extraSeq }));
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test('Azul preserves manual viewing within a turn and resumes automatic following at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport); const send = await scene(page);
    const footer = page.locator('[data-game-board-actions]');
    const before = await footer.boundingBox();
    send('4_move_1'); await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
    send('4_move_2');
    const action = fixtures['4_move_2'].view.azul.roomData.lastAction!;
    await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', action.playerID);
    await expect(page.locator('.az-observed-action')).toContainText('第 ' + (action.row + 1) + ' 行');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.az-source-panel')).toBeVisible();
    await page.locator('.az-player-strip > button').first().click();
    const own = fixtures['4_initial'].view.azul.playerId;
    send('4_move_2', 20);
    await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', own);
    await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
    send('4_move_3', 20);
    const next = fixtures['4_move_3'].view.azul.roomData;
    await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', next.lastAction!.playerID);
    await expect(page.locator('canvas[data-azul-motion="take"]')).toHaveAttribute('data-painted', 'true');
    await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
    await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', next.currentPlayer);
    await expect(page.locator('[data-game-match-topbar]')).not.toContainText('正在对局');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await footer.boundingBox()).toEqual(before);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.screenshot({ path: test.info().outputPath('opponent-inline.png') });
  });
}

test('Azul shows the authoritative settled score in the inline artwork and ledger', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const send = await scene(page, '4_move_1');
  send('4_settled');
  await expect(page.getByRole('heading', { name: '轮末上墙' })).toBeVisible();
  const data = fixtures['4_settled'].view.azul;
  await expect(page.locator('.az-player-strip [data-azul-score-player="' + data.playerId + '"]')).toContainText(String(data.playerData[data.playerId].score));
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.az-source-panel')).toHaveCount(0);
});

test('Azul two-player opponent placement is visible before the human turn resumes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const send = await scene(page, '2_initial');
  send('2_move_1'); await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  send('2_move_2');
  const actor = fixtures['2_move_2'].view.azul.roomData.lastAction!.playerID;
  await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', actor);
  await expect(page.locator('.az-observed-action')).toContainText('第 2 行');
  await expect(page.locator('canvas[data-azul-motion="take"]')).toHaveAttribute('data-painted', 'true');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', fixtures['2_move_2'].view.azul.playerId);
});
