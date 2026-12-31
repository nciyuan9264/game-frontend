import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/azul/model/session';

// Existing engine-generated packets from the online motion regression.
type Packet = { roomID: string; matchID: string; seq: number; view: { azul: GameSnapshot } };
const packets = {
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-observer.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-motion.json', import.meta.url), 'utf8')),
} as Record<string, Packet>;

async function install(page: Page, initial = '4_initial') {
  await page.addInitScript(() => localStorage.setItem('azul-auto-observe', '1'));
  const packet = packets[initial], view = packet.view.azul;
  let socket: { send: (message: string) => void } | undefined;
  const sent: string[] = [];
  await page.route('**/pam-api/**', route => route.fulfill({ json: {
    status_code: 0, message: 'ok', data: route.request().url().includes('/auth/profile')
      ? { user_id: view.playerId, display_name: '你', avatar: '', roles: ['player'] }
      : { roomID: packet.roomID, gameType: 'azul', ownerPlayerID: view.playerId, maxPlayers: 4, status: 'playing',
        visibility: 'private', currentMatchID: packet.matchID, players: Object.values(view.roomData.players),
        metrics: { azul: { progressCurrent: 0, progressTotal: 0 } } },
  } }));
  await page.routeWebSocket(() => true, async ws => {
    socket = ws; ws.onMessage(message => sent.push(String(message)));
    await new Promise(resolve => setTimeout(resolve, 100)); ws.send(JSON.stringify(packet));
  });
  await page.goto('/game/azul/match?roomID=' + packet.roomID);
  await expect(page.locator('.az-player-board')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return { sent, send: (key: string, seq?: number) => socket!.send(JSON.stringify({ ...packets[key], seq: seq ?? packets[key].seq })) };
}

async function geometry(page: Page) {
  return page.evaluate(() => {
    const out: Record<string, { x: number; y: number; width: number; height: number }> = {};
    for (const selector of ['.az-player-board', '.az-source-panel', '[data-game-board-actions]']) {
      const element = document.querySelector(selector)!;
      const { x, y, width, height } = element.getBoundingClientRect();
      out[selector] = { x, y, width, height };
    }
    return out;
  });
}
function stable(before: Awaited<ReturnType<typeof geometry>>, after: Awaited<ReturnType<typeof geometry>>) {
  for (const [selector, rect] of Object.entries(before)) for (const key of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(after[selector][key] - rect[key]), selector + ' ' + key).toBeLessThanOrEqual(1);
  }
}

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
  test('Azul inline artwork and confirmed flights stay stable at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    const stream = await install(page);
    const before = await geometry(page);
    const floorInsets = await page.locator('.az-floor').evaluate(node => {
      const outer = node.getBoundingClientRect(), tiles = [...node.querySelectorAll('.az-tile')].map(tile => tile.getBoundingClientRect());
      return [tiles[0].top - outer.top, outer.bottom - tiles[0].bottom, tiles[0].left - outer.left, outer.right - tiles.at(-1)!.right];
    });
    expect(Math.max(...floorInsets) - Math.min(...floorInsets)).toBeLessThanOrEqual(1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.locator('.az-player-strip > button').nth(1).click();
    const opponentID = packets['4_initial'].view.azul.roomData.playerOrder[1];
    await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', opponentID);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    stable(before, await geometry(page));
    await page.locator('.az-player-strip > button').first().click();
    await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveAttribute('data-game-dialog-placement', 'bottom');
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.az-source-panel')).toBeVisible();
    for (const label of ['放入第 2 行', '放入第 4 行', '全部放入地板行', '放入第 1 行']) {
      await page.getByRole('button', { name: label, exact: true }).click();
      stable(before, await geometry(page));
      expect(await page.locator('.az-pattern-eligible').first().evaluate(node => getComputedStyle(node).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
      const costsCentered = await page.locator('.az-floor-slot').evaluateAll(nodes => nodes.every(node => {
        const tile = node.querySelector('.az-tile')!.getBoundingClientRect(), cost = node.querySelector('.az-floor-cost')!.getBoundingClientRect();
        return Math.abs((tile.left + tile.right - cost.left - cost.right) / 2) <= 1
          && Math.abs((tile.top + tile.bottom - cost.top - cost.bottom) / 2) <= 1;
      }));
      expect(costsCentered).toBe(true);
    }
    await page.getByRole('button', { name: '重选花砖', exact: true }).click();
    await expect(page.getByRole('button', { name: '先选择一组花砖', exact: true })).toBeDisabled();
    stable(before, await geometry(page));
    await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).click();
    await page.getByRole('button', { name: '放入第 2 行', exact: true }).click();
    const confirm = page.getByRole('button', { name: '确认拿砖 · 第 2 行', exact: true });
    expect((await confirm.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('[data-game-board-actions] button')).toHaveCount(1);
    await expect(page.locator('[data-game-board-actions]')).not.toContainText('蓝砖');
    await confirm.click();
    await expect.poll(() => stream.sent.filter(value => value.includes('game_take_tiles')).length).toBe(1);
    await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
    stable(before, await geometry(page));
    stream.send('4_move_1');
    const ownFlight = page.locator('canvas[data-azul-motion="take"]');
    await expect(ownFlight).toHaveAttribute('data-painted', 'true');
    expect(await ownFlight.evaluate(node => getComputedStyle(node).pointerEvents)).toBe('none');
    stable(before, await geometry(page));
    await expect(ownFlight).toHaveCount(0);
    await expect(page.locator('.az-motion-arriving')).toHaveCount(0);
    stream.send('4_move_2');
    const actor = packets['4_move_2'].view.azul.roomData.lastAction!.playerID;
    await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', actor);
    const opponentFlight = page.locator('canvas[data-azul-motion="take"]');
    await expect(opponentFlight).toHaveAttribute('data-painted', 'true');
    const takenSource = packets['4_move_2'].view.azul.roomData.lastAction!.source;
    await expect(page.locator(takenSource < 0 ? '.az-center' : '[data-azul-factory="' + takenSource + '"]')).toHaveClass(/az-source-selected/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.az-source-panel')).toBeVisible();
    expect(await page.locator('.az-factory-card').first().evaluate(node => getComputedStyle(node).opacity)).toBe('1');
    expect(await page.locator('.az-pattern-row').first().evaluate(node => getComputedStyle(node).opacity)).toBe('1');
    stable(before, await geometry(page));
    await page.screenshot({ path: test.info().outputPath('opponent-flight.png') });
    await expect(opponentFlight).toHaveCount(0);
    stream.send('4_move_2', 100);
    await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
    stable(before, await geometry(page));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.locator('.az-table-scroll').evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test('Azul floor starter token shows only the red penalty at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport);
    const stream = await install(page);
    await expect(page.locator('.az-center .az-tile-first > b')).toBeVisible();
    const before = await geometry(page);
    stream.send('4_before_settlement');
    const data = packets['4_before_settlement'].view.azul;
    const starter = data.roomData.playerOrder.find(id => data.playerData[id].floor.includes(5))!;
    await page.locator('[data-azul-player="' + starter + '"]').click();
    await expect(page.locator('[data-azul-artwork-transition="running"]')).toHaveCount(0);
    const slot = page.locator('.az-floor-slot').filter({ has: page.locator('.az-tile-first') });
    await expect(slot.locator('.az-tile-first')).toBeVisible();
    await expect(slot.locator('.az-tile-first > b')).toBeHidden();
    await expect(slot.locator('.az-floor-cost')).toHaveText('−1');
    await expect(slot.locator('.az-floor-cost')).toBeVisible();
    expect(await slot.locator('.az-floor-cost').evaluate(node => getComputedStyle(node).color)).toBe('rgb(166, 76, 51)');
    stable(before, await geometry(page));
    await page.screenshot({ path: test.info().outputPath('floor-starter-penalty.png') });
  });
}

for (const height of [640, 641, 760, 761]) {
  test('Azul keeps every core module visible at height ' + height, async ({ page }) => {
    await page.setViewportSize({ width: 390, height });
    await install(page);
    const core = await geometry(page);
    expect(core['.az-source-panel'].y + core['.az-source-panel'].height).toBeLessThanOrEqual(core['[data-game-board-actions]'].y);
    expect(await page.locator('.az-table-scroll').evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
    await expect(page.locator('[data-game-board-actions] button')).toHaveCount(1);
    await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveAttribute('data-game-dialog-placement', 'bottom');
    expect((await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
}

test('Azul reduced motion and late synchronization show state without historical playback', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const stream = await install(page, '4_move_1');
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  stream.send('4_move_2');
  await expect(page.locator('.az-factory-card')).not.toHaveCount(0);
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('.az-player-strip > button').first().click();
  const id = packets['4_move_2'].view.azul.playerId;
  await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', id);
});

test('Azul round wall effects use authoritative scores and leave no hidden tiles in the next round', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const stream = await install(page, '4_before_settlement');
  stream.send('4_settled');
  await expect(page.getByRole('heading', { name: '轮末上墙', exact: true })).toBeVisible();
  const wall = page.locator('canvas[data-azul-motion="wall"]');
  await expect(wall).toHaveAttribute('data-painted', 'true');
  await expect(wall).toHaveCount(0);
  const id = packets['4_settled'].view.azul.playerId;
  const score = packets['4_settled'].view.azul.roomData.roundResults[id].after;
  await expect(page.locator('.az-player-strip [data-azul-score-player="' + id + '"]')).toContainText(String(score));
  stream.send('4_next_round');
  await expect(page.locator('.az-factory-card')).not.toHaveCount(0);
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(page.locator('.az-motion-arriving')).toHaveCount(0);
});

for (const height of [761, 844]) {
  test('Azul shared bottom safe area preserves actions at height ' + height, async ({ page }) => {
    await page.setViewportSize({ width: 390, height });
    await install(page);
    await page.locator('.az-compact-play').evaluate(node => (node as HTMLElement).style.setProperty('padding-bottom', 'calc(var(--game-match-section-gap) + 34px)', 'important'));
    const safe = await geometry(page);
    expect(safe['[data-game-board-actions]'].y + safe['[data-game-board-actions]'].height).toBeLessThanOrEqual(height - 34);
    expect(await page.locator('.az-table-scroll').evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
    await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).click();
    await page.getByRole('button', { name: '放入第 2 行', exact: true }).click();
    stable(safe, await geometry(page));
  });
}
