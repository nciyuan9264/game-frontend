import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { GameSnapshot } from '../src/features/cantstop/model/session';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';

const states = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')) as Record<string, { phase: string; view: CompositionSnapshot }[]>;
test.use({ deviceScaleFactor: 2 });
test.describe.configure({ mode: 'parallel' });
async function open(page: Page, width: number, height: number, count: number) {
  await page.setViewportSize({ width, height });
  const first = structuredClone(states.cantstop.find(state => state.phase === 'choose')!.view);
  const data = Object.values(first.view)[0] as unknown as GameSnapshot;
  data.seq = first.seq = 10;
  const order = data.roomData.playerOrder.slice(0, count);
  data.playerId = order[0]; data.roomData.currentPlayer = order[0]; data.roomData.playerOrder = order; data.roomData.claimedBy = {};
  order.forEach((id, index) => {
    const player = data.roomData.players[id];
    player.displayName = ['N次元', '阿橙', '阿青', '一位名字很长的登山玩家'][index];
    player.name = player.displayName; player.ai = index > 0; player.online = true; player.seatIndex = index; player.avatar = '';
    data.playerData[id].claimedColumns = [];
  });
  const envelope = () => ({ ...first, seq: data.seq, view: { cantstop: data } });
  const game = await installCompositionGame(page, 'cantstop', { playSnapshot: envelope() as unknown as CompositionSnapshot }); game.startPlay();
  let socket: WebSocketRoute | undefined;
  await page.routeWebSocket('**', channel => { socket = channel; channel.send(JSON.stringify(envelope())); channel.onMessage(() => {}); });
  await page.goto(`/game/cantstop/match?roomID=${game.roomID}`);
  await expect(page.getByTestId('cantstop-play')).toBeVisible(); await page.evaluate(() => document.fonts.ready);
  return { data, order, send: () => { data.seq += 1; socket!.send(JSON.stringify(envelope())); } };
}
const rectangles = (page: Page) => page.evaluate(() => Object.fromEntries(['.cs-player-rail', '.cs-route-board', '.cs-decision-panel', '.cs-decision-controls'].map(selector => {
  const r = document.querySelector(selector)!.getBoundingClientRect(); return [selector, { x: r.x, y: r.y, width: r.width, height: r.height }];
})));
async function stable(page: Page, before: Awaited<ReturnType<typeof rectangles>>) {
  const actual = await rectangles(page);
  for (const [name, box] of Object.entries(actual)) for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(box[key] - before[name][key]), `${name} ${key}`).toBeLessThanOrEqual(1);
}
async function completeBoard(page: Page) {
  await expect(page.locator('.cs-step')).toHaveCount(83);
  expect(await page.locator('.cs-route-board').evaluate(board => {
    const r = board.getBoundingClientRect();
    return [...board.querySelectorAll('.cs-step')].every(step => {
      const b = step.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1;
    });
  })).toBe(true);
  await expect(page.locator('.cs-decision-controls')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => ({ x: document.documentElement.scrollWidth - innerWidth, y: document.documentElement.scrollHeight - innerHeight }))).toEqual({ x: 0, y: 0 });
}

for (const [width, height, count] of [[320, 568, 3], [320, 800, 3], [357, 800, 3], [390, 844, 3], [390, 641, 3], [390, 844, 2], [767, 800, 4], [768, 800, 4], [1024, 768, 4], [1440, 900, 4], [2560, 1440, 4]]) {
  test(`readable player identities at ${width}×${height}, ${count} seats`, async ({ page }, info) => {
    const game = await open(page, width, height, count); await completeBoard(page);
    const root = page.locator('.cs-player-rail'), rail = page.locator('[data-game-scroll-region="cantstop-players"]');
    if (width < 768 && height <= 640) { await expect(root).toBeHidden(); return; }
    await expect(root).toBeVisible(); await expect(rail.locator('article')).toHaveCount(count);
    await expect(rail.locator('.cs-player-name b').first()).toHaveCSS('font-size', width < 768 ? '13px' : '14px');
    await expect(rail.locator('.cs-flag-count>b').first()).toHaveCSS('font-size', '19px');
    const sizes = await rail.locator('article').evaluateAll(cards => cards.map(card => {
      const r = card.getBoundingClientRect(), top = card.querySelector('.cs-player-identity')!.getBoundingClientRect(), bottom = card.querySelector('.cs-player-progress')!.getBoundingClientRect();
      const name = card.querySelector<HTMLElement>('.cs-player-label')!, count = card.querySelector('.cs-flag-count')!.getBoundingClientRect(), kind = card.querySelector('.cs-player-kind')?.getBoundingClientRect();
      return { height: r.height, width: r.width, separated: top.bottom <= bottom.top, contained: top.left >= r.left && top.right <= r.right && bottom.left >= r.left && bottom.right <= r.right,
        name: name.textContent, nameFits: name.scrollWidth <= name.clientWidth + 1, metadataFits: !kind || count.right <= kind.left + 1 };
    }));
    for (const [index, size] of sizes.entries()) {
      expect(size.height).toBe(width < 768 ? 72 : 84); expect(size.width).toBeGreaterThanOrEqual(width < 768 ? 102 : 160);
      expect(size.separated && size.contained && size.metadataFits).toBe(true); if (index < 3) expect(size.nameFits, String(size.name)).toBe(true);
    }
    if (count === 3 && width >= 357 && width < 768) expect(await rail.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    if (await rail.getAttribute('data-game-rail-scrollable') === 'true') {
      const before = await rectangles(page); await rail.focus(); await rail.press('ArrowRight');
      await expect.poll(() => rail.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
      await expect(rail.locator('article').last()).toBeInViewport({ ratio: 1 }); await stable(page, before);
      await rail.press('ArrowLeft'); await expect.poll(() => rail.evaluate(node => node.scrollLeft)).toBe(0);
      game.data.roomData.currentPlayer = game.order.at(-1)!; game.data.roomData.turnNumber += 1;
      game.data.roomData.gameStatus = 'roll'; game.data.roomData.pairingOptions = []; game.send();
      await expect(rail.locator('article').last()).toHaveAttribute('aria-current', 'true');
      await expect(rail.locator('article').last()).toBeInViewport({ ratio: 1 }); await stable(page, before);
    }
    await root.screenshot({ path: info.outputPath('players.png') });
    if (width === 390 && height === 844 && count === 3) {
      const directory = path.resolve('.artifacts/cantstop-player-layout'); mkdirSync(directory, { recursive: true });
      await root.screenshot({ path: path.join(directory, '390-three-players.png') });
      await page.screenshot({ path: path.join(directory, '390-game.png') });
    }
  });
}

test('player identity, pending, ownership and active-seat changes preserve the board and actions', async ({ page }) => {
  const game = await open(page, 390, 844, 3), { data, order, send } = game, d = data.roomData;
  const before = await rectangles(page);
  await page.getByTestId('cantstop-option-0').click(); await stable(page, before);
  await page.getByTestId('cantstop-advance').click(); await expect(page.getByTestId('cantstop-advance')).toHaveAttribute('aria-busy', 'true'); await stable(page, before);
  const action = (kind: 'advance' | 'bank' | 'nextTurn', gain: number) => {
    const entry = { id: (d.activityLog.at(-1)?.id ?? 0) + 1, kind, gain, columns: kind === 'bank' ? [3] : [], playerID: d.currentPlayer, turnNumber: d.turnNumber, rollNumber: d.rollNumber, automatic: false };
    d.activityLog.push(entry); d.lastAction = entry;
  };
  d.gameStatus = 'decide'; d.runners = { 3: 5, 5: 1 }; d.turnGain = 6; d.pairingOptions = []; action('advance', 6); send();
  await expect(page.getByTestId('cantstop-bank')).toBeEnabled(); await stable(page, before);
  await page.getByTestId('cantstop-bank').click(); await expect(page.getByTestId('cantstop-bank')).toHaveAttribute('aria-busy', 'true'); await stable(page, before);
  d.gameStatus = 'banked'; d.claimedBy[3] = order[0]; data.playerData[order[0]].claimedColumns = [3];
  data.playerData[order[0]].savedProgress = { ...d.runners }; d.runners = {}; d.dice = []; action('bank', 6); send();
  await expect(page.locator(`[data-cs-player="${order[0]}"] .cs-flag-count>b`)).toHaveText('1'); await stable(page, before);
  action('nextTurn', 0); d.turnNumber += 1; d.rollNumber = 0; d.gameStatus = 'roll'; d.currentPlayer = order[1];
  d.players[order[0]].displayName = '一个突然变得很长的玩家名字'; d.players[order[0]].online = false; send();
  await expect(page.locator(`[data-cs-player="${order[1]}"]`)).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('button', { name: /的回合$/ })).toBeDisabled(); await stable(page, before); await completeBoard(page);
});
