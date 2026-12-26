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
  test(`Azul follows confirmed opponent moves and remembers dismissal at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const send = await scene(page);
    const footer = page.locator(viewport.width < 768 ? '.az-mobile-action' : '.az-play-grid > aside .az-action-panel');
    await expect(footer.locator('h2,p')).toHaveCount(0);
    await expect(footer.getByRole('button', { name: '先选择一组花砖' })).toBeVisible();
    const before = await footer.boundingBox();
    send('4_move_1');
    const dialog = page.getByRole('dialog', { name: '阿禾的本回合' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: '正在选砖' })).toBeVisible();
    await expect(dialog.getByRole('region', { name: '本轮预计得分' })).toBeVisible();
    await expect(dialog.locator('.az-player-board')).toBeVisible();
    expect(await dialog.getAttribute('data-game-dialog-placement')).toBe('bottom');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath(`opponent-wait-${viewport.width}.png`) });
    send('4_move_2');
    const action = fixtures['4_move_2'].view.azul.roomData.lastAction!;
    await expect(dialog.locator('.az-observed-action')).toContainText(`第 ${action.row + 1} 行`);
    await expect(dialog.locator('.az-board-row-observed')).toHaveCount(1);
    const score = fixtures['4_move_2'].view.azul.roomData.roundPreview![action.playerID];
    await expect(dialog.getByRole('region', { name: '本轮预计得分' }).locator('strong')).toHaveText(`${score.after - score.before > 0 ? '+' : ''}${score.after - score.before} 分`);
    await page.screenshot({ path: test.info().outputPath(`opponent-action-${viewport.width}.png`) });
    await dialog.getByRole('button', { name: '关闭面板' }).click();
    await expect(dialog).toHaveCount(0);
    send('4_move_2', 20);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    send('4_move_3', 20);
    const third = page.getByRole('dialog', { name: '南风的本回合' });
    await expect(third).toBeVisible();
    const box = await third.boundingBox();
    await page.mouse.click(Math.max(1, box!.x + 1), Math.max(1, box!.y - 8));
    await expect(third).toHaveCount(0);
    send('4_move_3', 30);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const after = await footer.boundingBox();
    if (viewport.width < 768) { expect(after!.height).toBeCloseTo(before!.height, 0); expect(after!.y).toBeCloseTo(before!.y, 0); }
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

test('Azul shows actual settled round score and clears auto watch on settlement', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const send = await scene(page, '4_move_1');
  await expect(page.getByRole('dialog', { name: '阿禾的本回合' })).toBeVisible();
  send('4_settled');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('region', { name: '轮末上墙与计分', exact: true })).toBeVisible();
  const player = fixtures['4_settled'].view.azul.roomData.playerOrder[0];
  await page.getByRole('button', { name: '查看你的墙面', exact: true }).click();
  const view = page.getByRole('dialog', { name: '同桌的作品' });
  await expect(view.getByRole('region', { name: '本轮实际得分' })).toBeVisible();
  const result = fixtures['4_settled'].view.azul.roomData.roundResults[player];
  await expect(view.getByRole('region', { name: '本轮实际得分' }).locator('strong')).toContainText(String(result.after - result.before));
  await expect(page.locator('.az-mobile-action')).not.toContainText('下一轮由');
});

test('Azul two-player opponent placement is visible before the human turn resumes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const send = await scene(page, '2_initial');
  send('2_move_1');
  const dialog = page.getByRole('dialog', { name: '阿禾的本回合' });
  await expect(dialog).toBeVisible();
  send('2_move_2');
  await expect(dialog.locator('.az-observed-action')).toContainText('第 2 行');
  await expect(dialog.locator('.az-tile-recent')).toHaveCount(2);
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('[data-game-match-topbar]').getByRole('timer')).toBeVisible();
});
