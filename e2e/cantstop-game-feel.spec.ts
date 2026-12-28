import { test, expect, type Page, type WebSocketRoute } from '@playwright/test';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';
import type { GameSnapshot } from '../src/features/cantstop/model/session';

const states = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')) as Record<string, { key: string; phase: string; view: CompositionSnapshot }[]>;
const capture = process.env.CANTSTOP_CAPTURE_BASELINE === '1';
const directory = process.env.CANTSTOP_BASELINE_DIR || '../cantstop-live-layout';
const baseline = JSON.parse(readFileSync(new URL('./fixtures/cantstop-live-layout.json', import.meta.url), 'utf8')) as { rectangles: Record<string, Record<string, { x: number; y: number; width: number; height: number }>> };
test.describe.configure({ mode: 'parallel' });
async function open(page: Page, width: number, height: number, phase: string) {
  await page.setViewportSize({ width, height });
  const source = states.cantstop.find(state => state.phase === phase)!;
  const fixture = await installCompositionGame(page, 'cantstop', { playSnapshot: structuredClone(source.view) }); fixture.startPlay();
  await page.goto(`/game/cantstop/match?roomID=${fixture.roomID}`);
  await expect(page.getByTestId('cantstop-play')).toBeVisible(); await page.evaluate(() => document.fonts.ready);
}
const rectangles = (page: Page) => page.evaluate(() => Object.fromEntries([
  '[data-game-match-topbar]', '[data-game-match-viewport]', '.cs-play', '.cs-game-layout', '.cs-board-side', '.cs-action-side', '.cs-mobile-dock',
].flatMap(selector => { const node = document.querySelector<HTMLElement>(selector); if (!node || !node.checkVisibility()) return []; const r = node.getBoundingClientRect(); return [[selector, { x: r.x, y: r.y, width: r.width, height: r.height }]]; })));

for (const [width, height] of [[320, 568], [390, 844], [1440, 900], [2560, 1440]]) for (const phase of ['choose', 'decide']) {
  test(`live frame ${width}×${height} ${phase}`, async ({ page }, info) => {
    await open(page, width, height, phase); const actual = await rectangles(page);
    const file = `${directory}/${width}-${height}-${phase}.json`;
    if (capture) { mkdirSync(directory, { recursive: true }); writeFileSync(file, JSON.stringify(actual, null, 2)); return; }
    const before = baseline.rectangles[`${width}-${height}-${phase}`];
    for (const [selector, box] of Object.entries(actual).filter(([name]) => ['[data-game-match-topbar]', '[data-game-match-viewport]'].includes(name))) for (const key of ['x', 'y', 'width', 'height'] as const) {
      expect(Math.abs(box[key] - before[selector][key]), `${selector} ${key}`).toBeLessThan(1);
    }
    await expect(page.locator('.cs-step')).toHaveCount(83);
    await expect(page.locator('[data-cs-column="7"] [data-cs-step="13"]')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.cs-step').first()).toBeInViewport({ ratio: 1 }); await expect(page.locator('.cs-step').last()).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
    if (width < 768) {
      await expect(page.locator('.cs-mobile-dock,.cs-under-board,.cs-activity')).toHaveCount(0);
      await expect(page.locator('.cs-route-board .cs-board-turn')).toHaveCount(1);
      const log = await page.getByRole('button', { name: '查看攀登日志', exact: true }).boundingBox();
      const panel = await page.locator('.cs-live-decision').boundingBox();
      expect(log!.x).toBeGreaterThan(width / 2); expect(log!.y).toBeGreaterThan(panel!.y + panel!.height);
      const controls = page.locator('.cs-live-decision .cs-decision-controls'); await expect(controls).toBeVisible();
      const controlsBox = await controls.boundingBox(); expect(controlsBox!.y + controlsBox!.height).toBeLessThanOrEqual(panel!.y + panel!.height);
      expect(await page.getByTestId('cantstop-play').evaluate(node => node.textContent!.includes('▲'))).toBe(false);
      if (phase === 'choose') {
        const advance = page.getByTestId('cantstop-advance'), box = await advance.boundingBox();
        expect(box!.width).toBeCloseTo(controlsBox!.width, 0); await expect(advance.locator('.lucide-arrow-up-right')).toHaveCount(1);
        if (width === 390) await expect(page.locator('.cs-pairings>button').last()).toBeInViewport({ ratio: 1 });
      } else {
        await expect(controls.locator('button').first()).toHaveAttribute('data-testid', 'cantstop-bank');
        await expect(controls.locator('button').last()).toHaveAttribute('data-testid', 'cantstop-continue');
      }
    }
    await page.screenshot({ path: info.outputPath('game.png') });
  });
}

test('single legal half-pair previews only its allowed route, then advances and banks on server frames', async ({ page }, info) => {
  test.skip(capture); await page.setViewportSize({ width: 390, height: 844 });
  const start = structuredClone(states.cantstop.find(state => state.phase === 'choose')!.view);
  const view = Object.values(start.view)[0] as unknown as { seq: number; playerId: string; playerData: Record<string, { savedProgress: Record<number, number>; savedStepCount: number }>; roomData: {
    gameStatus: string; currentPlayer: string; nextPlayer: string; turnNumber: number; rollNumber: number; dice: number[]; runners: Record<number, number>; claimedBy: Record<number, string>; turnGain: number; lostGain: number;
    playerOrder: string[]; pairingOptions: { actionID: string; pairingIndex: number; variantIndex: number; sums: number[]; diceIndexes: number[]; advances: Record<number, number>; runnerPositions: Record<number, number>; stepCount: number }[];
    activityLog: { id: number; kind: string; playerID: string; turnNumber: number; rollNumber: number; columns: number[]; gain: number; automatic?: boolean }[]; lastAction?: { id: number; kind: string; playerID: string; turnNumber: number; rollNumber: number; columns: number[]; gain: number; automatic?: boolean };
  } };
  const d = view.roomData, self = view.playerId, peer = d.playerOrder.find(id => id !== self)!;
  start.seq = 10; view.seq = 10; d.dice = [1, 6, 4, 5]; d.runners = { 3: 1, 8: 1, 9: 4 }; d.claimedBy = { 7: peer }; d.turnGain = 5;
  view.playerData[self].savedProgress = { 9: 1 }; view.playerData[self].savedStepCount = 1;
  d.pairingOptions = [{ actionID: 'only-nine', pairingIndex: 0, variantIndex: 0, sums: [7, 9], diceIndexes: [0, 1, 2, 3], advances: { 9: 1 }, runnerPositions: { 3: 1, 8: 1, 9: 5 }, stepCount: 1 }];
  const fixture = await installCompositionGame(page, 'cantstop', { playSnapshot: start }); fixture.startPlay();
  const commands: { type: string; commandID: string; payload?: { cantstop?: { advance?: { actionID: string } } } }[] = []; let channel: WebSocketRoute | undefined;
  await page.routeWebSocket('**', socket => { channel = socket; socket.send(JSON.stringify(start)); socket.onMessage(message => commands.push(JSON.parse(String(message)))); });
  await page.goto(`/game/cantstop/match?roomID=${fixture.roomID}`);
  const option = page.getByTestId('cantstop-option-0'); await expect(option).toHaveAttribute('aria-pressed', 'true');
  await expect(option.locator('.blocked b')).toHaveText('7');
  await expect(page.locator('[data-cs-column="7"] .cs-ghost-pin')).toHaveCount(0); await expect(page.locator('[data-cs-column="9"] .cs-ghost-pin')).toHaveCount(1);
  const board = await page.locator('.cs-route-board').boundingBox(), dock = await page.locator('.cs-decision-controls').boundingBox();
  await page.getByTestId('cantstop-advance').click(); await expect.poll(() => commands.length).toBe(1);
  expect(commands[0].payload?.cantstop?.advance?.actionID).toBe('only-nine');
  await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-cs-motion', 'idle');
  const advanced = structuredClone(start), a = Object.values(advanced.view)[0] as unknown as typeof view;
  advanced.seq = 11; a.seq = 11; a.roomData.gameStatus = 'decide'; a.roomData.runners[9] = 5; a.roomData.turnGain = 6; a.roomData.pairingOptions = [];
  const move = { id: 2, kind: 'advance', playerID: self, turnNumber: 1, rollNumber: 1, columns: [9], gain: 1, automatic: false };
  a.roomData.activityLog.push(move); a.roomData.lastAction = move; channel!.send(JSON.stringify(advanced));
  await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-cs-motion', 'advance');
  expect(await page.locator('.cs-runner').evaluateAll(nodes => nodes.every(node => !node.textContent && getComputedStyle(node).borderRadius === '50%'))).toBe(true);
  await expect.poll(() => page.getByTestId('cantstop-motion').getAttribute('data-particles')).not.toBe('0');
  await expect(page.getByTestId('cantstop-bank')).toBeEnabled();
  await page.screenshot({ path: info.outputPath('advance.png') });
  await page.getByTestId('cantstop-bank').click(); await expect.poll(() => commands.length).toBe(2);
  channel!.send(JSON.stringify({ schemaVersion: 2, type: 'COMMAND_RESULT', roomID: start.roomID, matchID: start.matchID, seq: 11, commandID: commands[1].commandID, accepted: true }));
  await expect(page.getByTestId('cantstop-motion')).not.toHaveAttribute('data-cs-motion', 'bank');
  const banked = structuredClone(advanced), b = Object.values(banked.view)[0] as unknown as typeof view;
  banked.seq = 12; b.seq = 12; b.playerData[self].savedProgress = { ...b.roomData.runners }; b.playerData[self].savedStepCount = 7;
  b.roomData.runners = {}; b.roomData.dice = []; b.roomData.gameStatus = 'banked';
  const bank = { ...move, id: 3, kind: 'bank', gain: 6, columns: [] }; b.roomData.activityLog.push(bank); b.roomData.lastAction = bank;
  channel!.send(JSON.stringify(banked)); await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-cs-motion', 'bank');
  await expect(page.getByText('保存 6 步', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /下一位|交给|开始我的回合/ })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('bank.png') });
  expect(await page.locator('.cs-route-board').boundingBox()).toEqual(board); expect(await page.locator('.cs-decision-controls').boundingBox()).toEqual(dock);
  await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-cs-motion', 'idle'); channel!.send(JSON.stringify(banked));
  await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-cs-motion', 'idle');
  const next = structuredClone(banked), n = Object.values(next.view)[0] as unknown as typeof view;
  next.seq = 13; n.seq = 13; n.roomData.turnNumber = 2; n.roomData.rollNumber = 0; n.roomData.turnGain = 0; n.roomData.gameStatus = 'roll'; n.roomData.currentPlayer = peer;
  const turn = { ...move, id: 4, kind: 'nextTurn', playerID: peer, turnNumber: 2, rollNumber: 0, gain: 0, columns: [] }; n.roomData.activityLog.push(turn); n.roomData.lastAction = turn;
  channel!.send(JSON.stringify(next)); await expect(page.getByRole('button', { name: /的回合$/ })).toBeDisabled();
  expect(commands.map(command => command.type)).toEqual(['game_advance', 'game_bank']);
  expect(await page.locator('.cs-route-board').boundingBox()).toEqual(board); expect(await page.locator('.cs-decision-controls').boundingBox()).toEqual(dock);
});

test('system reduced motion and hiding the page stop the visual layer', async ({ page }) => {
  test.skip(capture); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, 390, 844, 'choose');
  await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-particles', '0');
  await expect(page.locator('[data-cs-dice-motion="rolling"]')).toHaveCount(0);
  await expect(page.getByRole('switch', { name: '减少动态效果' })).toHaveCount(0);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-particles', '0');
  await page.goto('/'); await expect(page.getByTestId('cantstop-motion')).toHaveCount(0);
});

for (const kind of ['bank', 'bust'] as const) test(`${kind}: actual ownership or lost progress drives particles without changing the scene`, async ({ page }, info) => {
  test.skip(capture); await page.setViewportSize({ width: 390, height: 844 });
  const first = structuredClone(states.cantstop.find(state => state.phase === 'decide')!.view), before = Object.values(first.view)[0] as unknown as GameSnapshot;
  first.seq = 10; before.seq = 10;
  if (kind === 'bank') { before.roomData.runners[3] = 5; before.roomData.turnGain = 6; }
  else { before.playerData[before.playerId].savedProgress = { 3: 1 }; before.playerData[before.playerId].savedStepCount = 1; before.roomData.runners[3] = 2; before.roomData.turnGain = 2; }
  const fixture = await installCompositionGame(page, 'cantstop', { playSnapshot: first }); fixture.startPlay(); let channel: WebSocketRoute | undefined;
  await page.routeWebSocket('**', socket => { channel = socket; socket.send(JSON.stringify(first)); socket.onMessage(() => {}); });
  await page.goto(`/game/cantstop/match?roomID=${fixture.roomID}`); await expect(page.getByTestId('cantstop-play')).toBeVisible();
  const board = await page.locator('.cs-route-board').boundingBox(), dock = await page.locator('.cs-decision-controls').boundingBox();
  await expect(page.locator('[data-cs-column="3"].closed')).toHaveCount(0);
  await page.getByTestId(kind === 'bank' ? 'cantstop-bank' : 'cantstop-continue').click();
  await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-cs-motion', 'idle');
  const next = structuredClone(first), after = Object.values(next.view)[0] as unknown as GameSnapshot; next.seq = 11; after.seq = 11;
  const event = { id: 3, kind, playerID: before.playerId, turnNumber: 1, rollNumber: kind === 'bank' ? 1 : 2, columns: kind === 'bank' ? [3] : [], gain: kind === 'bank' ? 6 : -2, automatic: false };
  if (kind === 'bank') {
    after.roomData.gameStatus = 'banked'; after.roomData.claimedBy[3] = before.playerId;
    after.playerData[before.playerId].savedProgress = { ...before.roomData.runners }; after.playerData[before.playerId].savedStepCount = 6;
    after.playerData[before.playerId].claimedColumns = [3]; after.roomData.dice = [];
  } else {
    const roll = { ...event, kind: 'roll' as const, gain: 0, columns: [], dice: [1, 2, 3, 4] }; after.roomData.activityLog.push(roll); event.id = 4;
    after.roomData.gameStatus = 'bust'; after.roomData.lostGain = 2; after.roomData.rollNumber = 2; after.roomData.dice = [1, 2, 3, 4];
  }
  after.roomData.activityLog.push(event); after.roomData.lastAction = event; after.roomData.runners = {}; channel!.send(JSON.stringify(next));
  await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-cs-motion', kind);
  await expect.poll(async () => Number(await page.getByTestId('cantstop-motion').getAttribute('data-particles'))).toBeGreaterThan(kind === 'bank' ? 48 : 0);
  if (kind === 'bank') {
    await expect(page.locator('[data-cs-column="3"].closed')).toHaveCount(1);
    await expect(page.locator('.cs-flag-count[data-cs-credit] b')).toHaveText('1');
  } else {
    await expect(page.locator('.cs-runner')).toHaveCount(0); await expect(page.getByText('失去 2 步', { exact: true })).toBeVisible();
    expect(after.playerData).toEqual(before.playerData);
  }
  expect(await page.locator('.cs-route-board').boundingBox()).toEqual(board); expect(await page.locator('.cs-decision-controls').boundingBox()).toEqual(dock);
  await page.screenshot({ path: info.outputPath('particles.png') });
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-particles', '0');
});
