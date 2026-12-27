import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { CatanRoomView } from '../src/api/generated/game-platform';

type EngineState = { key: string; view: { seq: number; roomID: string; matchID: string; view: { catan: CatanRoomView } } };
const states: Record<string, EngineState[]> = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8'));
const scenarios = states.catan;
const initial = scenarios.find(state => state.key === 'setup_settlement')!.view;
function frameFor(key: string, seq: number) {
  const frame = structuredClone(scenarios.find(state => state.key === key)!.view);
  frame.seq = seq;
  return frame;
}
for (const [width, height] of [[320, 568], [360, 800], [390, 844], [390, 640], [390, 641], [390, 760], [390, 761]]) {
  test(`Catan board and primary action stay fixed across steps at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(({ frame }) => {
      let current: FixtureSocket;
      let pending: { commandID: string } | undefined;
      class FixtureSocket {
        static CONNECTING = 0; static OPEN = 1; static CLOSED = 3;
        readyState = 0; url: string; onopen: ((event: Event) => void) | null = null; onmessage: ((event: MessageEvent) => void) | null = null; onclose: ((event: CloseEvent) => void) | null = null;
        constructor(url: string) { this.url = url; current = this; setTimeout(() => { this.readyState = 1; this.onopen?.(new Event('open')); this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(frame) })); }); }
        send(message: string) { const command = JSON.parse(message) as { commandID?: string }; if (command.commandID) pending = { commandID: command.commandID }; }
        close() { this.readyState = 3; this.onclose?.(new CloseEvent('close', { code: 1000, wasClean: true })); }
      }
      window.WebSocket = FixtureSocket as unknown as typeof WebSocket;
      (window as unknown as { publishCatanFrame: (value: unknown) => void }).publishCatanFrame = value => { const next = value as typeof frame; if (pending) { current.onmessage?.(new MessageEvent('message', { data: JSON.stringify({ schemaVersion: 2, type: 'COMMAND_RESULT', roomID: next.roomID, matchID: next.matchID, seq: next.seq, commandID: pending.commandID, accepted: true }) })); pending = undefined; } current.onmessage?.(new MessageEvent('message', { data: JSON.stringify(value) })); };
    }, { frame: initial });
    const view = initial.view.catan;
    await page.route('**/platform/**', route => {
      const path = new URL(route.request().url()).pathname;
      let data: unknown = { completed: true, options: [] };
      if (path.endsWith('/auth/profile')) data = { user_id: view.playerId, display_name: '预览玩家', email: 'preview@gamebus.online', roles: ['player'], avatar: '' };
      if (path.includes('/rooms/')) data = { roomID: initial.roomID, gameType: 'catan', status: 'playing', visibility: 'private', ownerUserID: view.playerId, ownerPlayerID: view.ownerID, maxPlayers: 4, playerCount: view.roomData.playerOrder.length, currentMatchID: initial.matchID, currentMatchStatus: 'running', nextRoundNo: 2, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), players: Object.values(view.roomData.players), metrics: { catan: { progressCurrent: 0, progressTotal: 0 } } };
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status_code: 0, message: 'ok', data }) });
    });
    await page.goto(`/game/catan/match?roomID=${initial.roomID}`);
    await expect(page.getByRole('button', { name: '确认放置村庄', exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const measure = () => page.evaluate(() => {
      const rect = (selector: string) => { const e = document.querySelector(selector)!; const r = e.getBoundingClientRect(); return { top: r.top, left: r.left, width: r.width, height: r.height, bottom: r.bottom }; };
      return { board: rect('.ct-board'), map: rect('.ct-board>svg'), actionRegion: rect('[data-game-board-actions]'), primary: rect('[data-game-primary-action]'), viewport: rect('[data-game-match-viewport]'), pageHeight: document.documentElement.scrollHeight, pageWidth: document.documentElement.scrollWidth };
    });
    const original = await measure(), samples: unknown[] = [];
    const stable = async (name: string) => {
      const current = await measure(); samples.push({ name, ...current });
      for (const region of ['board', 'map', 'actionRegion', 'primary'] as const) for (const property of ['top', 'left', 'height', 'width'] as const) expect(Math.abs(current[region][property] - original[region][property]), `${name}: ${region}.${property}`).toBeLessThanOrEqual(1);
      expect(current.pageHeight).toBeLessThanOrEqual(height + 1); expect(current.pageWidth).toBeLessThanOrEqual(width + 1);
      expect(current.primary.bottom).toBeLessThanOrEqual(height); expect(current.primary.height).toBeGreaterThanOrEqual(44);
    };
    expect(original.board.height).toBeGreaterThanOrEqual(height <= 640 ? 150 : height <= 720 ? 200 : 250);
    expect(original.map.height).toBeGreaterThanOrEqual(height <= 640 ? 150 : height <= 720 ? 200 : 250);
    let camera: string | null = null;
    if (height > 640) { await page.getByRole('button', { name: '放大棋盘', exact: true }).click(); camera = await page.locator('.ct-board svg > g').getAttribute('transform'); await stable('zoom view'); }
    await page.getByRole('button', { name: '选择候选 A', exact: true }).click(); await stable('selected settlement');
    await page.getByRole('button', { name: '查看其他合法位置', exact: true }).click(); await stable('candidate pagination');
    await expect(page.getByRole('button', { name: '确认放置村庄', exact: true })).toBeDisabled();
    await page.getByRole('button', { name: '选择候选 A', exact: true }).click();
    await page.getByRole('button', { name: '确认放置村庄', exact: true }).click();
    await expect(page.getByRole('button', { name: '确认放置村庄', exact: true })).toBeDisabled();
    await expect(page.locator('.ct-candidate-options button')).toHaveCount(6);
    await stable('pending submission');
    const publish = async (frame: unknown) => page.evaluate(frame => (window as unknown as { publishCatanFrame: (value: unknown) => void }).publishCatanFrame(frame), frame);
    let seq = 3;
    for (const key of ['setup_road', 'roll', 'action']) {
      await publish(frameFor(key, seq++));
      await expect(page.locator('.ct-phase')).toContainText(key === 'setup_road' ? '放置相连道路' : key === 'roll' ? '掷骰收获' : '建设与交易');
      await stable(key);
      if (camera) expect(await page.locator('.ct-board svg > g').getAttribute('transform')).toBe(camera);
      if (key === 'setup_road') { await page.getByRole('button', { name: '选择候选 A', exact: true }).click(); await stable('selected road'); }
      if (width === 390 && height === 844) await page.screenshot({ path: `../../stable-${key}-390.png` });
    }
    await page.getByRole('button', { name: '建造道路', exact: true }).click(); await stable('construction options');
    await page.getByRole('button', { name: '取消建造', exact: true }).click(); await stable('cancel construction');
    const waiting = frameFor('roll', seq++), waitingView = waiting.view.catan as unknown as CatanRoomView;
    waitingView.roomData.currentPlayer = waitingView.roomData.playerOrder.find(id => id !== waitingView.playerId)!;
    waitingView.roomData.legalBuilds = [];
    await publish(waiting); await expect(page.locator('[data-game-primary-action] button')).toBeDisabled(); await stable('opponent turn');
    if (width === 390 && height === 844) await page.screenshot({ path: '../../stable-opponent-390.png' });
    await testInfo.attach('stable-regions.json', { body: JSON.stringify({ original, samples }, null, 2), contentType: 'application/json' });
  });
}
