import { test, expect, type Page, type WebSocketRoute } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/yahtzee/model/session';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';
const raw = JSON.parse(readFileSync(new URL('../src/features/dev-preview/yahtzee-fixtures.json', import.meta.url), 'utf8')) as { play: GameSnapshot; roll: GameSnapshot };
const baseline = process.env.YAHTZEE_CAPTURE_BASELINE === '1';
const evidence = process.env.YAHTZEE_BASELINE_DIR || '../yahtzee-motion-baseline';
const liveGeometry = JSON.parse(readFileSync(new URL('./fixtures/yahtzee-production-layout.json', import.meta.url), 'utf8')) as {
  rectangles: Record<string, Record<string, { x: number; y: number; width: number; height: number }>>;
};
test.describe.configure({ mode: 'parallel' });
test.use({ viewport: { width: 393, height: 695 }, video: { mode: 'on', size: { width: 393, height: 695 } } });
function frame(state: 'play' | 'roll', count = 2) {
  const data = structuredClone(raw[state]), ids = data.roomData.playerOrder.slice(0, count);
  data.roomData.playerOrder = ids; data.roomData.players = Object.fromEntries(ids.map(id => [id, data.roomData.players[id]]));
  return { schemaVersion: 2, type: 'ROOM_SYNC', roomID: data.roomID, matchID: data.matchID, seq: data.seq, view: { yahtzee: data } } as CompositionSnapshot;
}
async function open(page: Page, width: number, height: number, count = 2, state: 'play' | 'roll' = 'roll') {
  await page.setViewportSize({ width, height }); await page.clock.setFixedTime(new Date(Date.parse(raw.roll.roomData.turnDeadline) - 95_000));
  const fixture = await installCompositionGame(page, 'yahtzee', { playSnapshot: frame(state, count) }); fixture.startPlay();
  await page.goto(`/game/yahtzee/match?roomID=${fixture.roomID}`); await expect(page.locator('[data-game-score-options]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return fixture;
}
const rectangles = (page: Page) => page.evaluate(() => Object.fromEntries([
  '[data-game-match-topbar]', '.yz-player-section', '.yz-dice-pane', '.yz-score-pane', '.yz-score-tabs [role=tablist]',
  '[data-game-score-options]', '.yz-match-actions', '[data-testid=die-0]',
].map(selector => { const node = document.querySelector(selector)!, rect = node.getBoundingClientRect(); return [selector, { x: rect.x, y: rect.y, width: rect.width, height: rect.height }]; })));
function expectStable(current: Awaited<ReturnType<typeof rectangles>>, expected: Awaited<ReturnType<typeof rectangles>>) {
  for (const [selector, rect] of Object.entries(current)) for (const key of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(rect[key] - expected[selector][key]), `${selector} ${key}`).toBeLessThan(1);
  }
}
for (const [width, height] of [[320, 568], [393, 695], [390, 844], [1440, 900]]) for (const count of [2, 4]) {
  test(`live layout ${width}×${height} with ${count} players`, async ({ page }, info) => {
    await open(page, width, height, count);
    const current = await rectangles(page), file = `${evidence}/${width}-${height}-${count}.json`;
    if (baseline) { mkdirSync(evidence, { recursive: true }); writeFileSync(file, JSON.stringify(current, null, 2)); }
    else {
      const expected = liveGeometry.rectangles[`${width}-${height}-${count}`];
      expectStable(current, expected);
      await expect(page.locator('.yz-dice-canvas')).toHaveCount(1);
      await expect(page.locator('.yz-player-browse')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
      await page.screenshot({ path: info.outputPath('motion.png') });
    }
  });
}
test('roll and credit feedback follow authoritative frames, not button clicks', async ({ page }, info) => {
  test.skip(baseline);
  const start = frame('play'), rolled = frame('roll'); rolled.seq = start.seq + 1;
  const value = Object.values(rolled.view)[0] as unknown as GameSnapshot; value.seq = rolled.seq;
  const commands: string[] = []; let channel: WebSocketRoute | undefined;
  await page.setViewportSize({ width: 393, height: 695 }); await page.clock.setFixedTime(new Date(Date.parse(raw.roll.roomData.turnDeadline) - 95_000));
  const game = await installCompositionGame(page, 'yahtzee', { playSnapshot: start }); game.startPlay();
  await page.routeWebSocket('**', socket => {
    channel = socket;
    socket.send(JSON.stringify(start)); socket.onMessage(message => {
      const command = JSON.parse(String(message)) as { type: string }; commands.push(command.type);
    });
  });
  await page.goto(`/game/yahtzee/match?roomID=${game.roomID}`); await expect(page.getByTestId('roll-dice')).toBeEnabled();
  const layout = await rectangles(page);
  await page.getByTestId('roll-dice').click(); await expect(page.locator('[data-dice-motion=rolling]')).toBeVisible();
  await expect(page.getByTestId('score-moment')).toHaveCount(0);
  await expect.poll(() => commands).toEqual(['game_roll_dice']);
  channel!.send(JSON.stringify(rolled));
  await expect(page.getByTestId('die-0')).toHaveAttribute('aria-label', /\d 点/);
  await expect(page.getByTestId('roll-dice')).toBeEnabled();
  await page.screenshot({ path: info.outputPath('rolling.png') });
  await page.getByRole('tab', { name: '组合区 7 项', exact: true }).click(); await page.getByTestId('score-chance').filter({ visible: true }).click();
  expectStable(await rectangles(page), layout);
  await expect(page.getByTestId('score-moment')).toHaveCount(0);
  const amount = value.roomData.scoreOptions.find(option => option.category === 'chance')!.score;
  await page.getByTestId('confirm-score').click();
  await expect.poll(() => commands).toEqual(['game_roll_dice', 'game_score']);
  await expect(page.getByTestId('score-moment')).toHaveCount(0);
  await expect(page.locator('.yz-player-score').first()).toHaveAttribute('aria-label', '0分');
  const next = structuredClone(rolled), view = Object.values(next.view)[0] as unknown as GameSnapshot;
  next.seq += 1; view.seq = next.seq; view.roomData.phaseVersion += 1; view.roomData.turnNumber += 1;
  view.roomData.currentPlayer = view.roomData.playerOrder[1]; view.roomData.rollCount = 0;
  view.roomData.dice = [0, 0, 0, 0, 0]; view.roomData.held = [false, false, false, false, false]; view.roomData.scoreOptions = [];
  view.playerData[view.playerId].scores.chance = amount;
  view.playerData[view.playerId].summary = { ...view.playerData[view.playerId].summary, total: amount, lower: amount, filled: 1 };
  view.roomData.activityLog.push({ ...value.roomData.activityLog[0], id: 2, kind: 'score', score: amount, category: 'chance' });
  channel!.send(JSON.stringify(next));
  await expect(page.getByTestId('score-moment')).toBeVisible();
  await expect(page.getByTestId('score-moment')).toHaveAttribute('data-score-amount', String(amount));
  await expect(page.locator('.yz-player-score').first()).toHaveAttribute('aria-label', `${amount}分`);
  expectStable(await rectangles(page), layout);
  await page.screenshot({ path: info.outputPath('credit.png') });
  await expect(page.getByTestId('score-moment')).toHaveCount(0);
  channel!.send(JSON.stringify(next));
  await expect(page.getByTestId('score-moment')).toHaveCount(0);
  await expect(page.locator('.yz-score-number-pulse')).toHaveCount(0);
  expect(commands).toEqual(['game_roll_dice', 'game_score']);
});
test('reduced motion suppresses dice tumbling and particles, without adding controls', async ({ page }) => {
  test.skip(baseline); await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, 393, 695);
  await expect(page.locator('.yz-reduced')).toBeVisible(); await expect(page.locator('[data-dice-motion=rolling]')).toHaveCount(0);
  await expect(page.locator('[data-particles]')).toHaveAttribute('data-particles', '0');
  await expect(page.getByRole('button', { name: /音效/ })).toHaveCount(0); await expect(page.getByRole('checkbox')).toHaveCount(0);
});
test('held dice stay still on reroll and hidden pages clear feedback', async ({ page }) => {
  test.skip(baseline);
  await page.setViewportSize({ width: 393, height: 695 });
  await page.clock.setFixedTime(new Date(Date.parse(raw.roll.roomData.turnDeadline) - 95_000));
  const initial = frame('roll'), game = await installCompositionGame(page, 'yahtzee', { playSnapshot: initial }); game.startPlay();
  let channel: WebSocketRoute | undefined;
  const commands: string[] = [];
  await page.routeWebSocket('**', socket => {
    channel = socket; socket.send(JSON.stringify(initial));
    socket.onMessage(message => commands.push((JSON.parse(String(message)) as { type: string }).type));
  });
  await page.goto(`/game/yahtzee/match?roomID=${game.roomID}`);
  await page.getByTestId('die-0').click();
  await expect.poll(() => commands).toEqual(['game_hold_die']);
  const held = structuredClone(initial), data = Object.values(held.view)[0] as unknown as GameSnapshot;
  held.seq += 1; data.seq = held.seq; data.roomData.held[0] = true;
  data.roomData.activityLog.push({ ...data.roomData.activityLog[0], id: 2, kind: 'hold', held: [...data.roomData.held] });
  channel!.send(JSON.stringify(held));
  await expect(page.getByTestId('die-0')).toHaveAttribute('aria-pressed', 'true');
  // Wait until the brief lock pulse finishes before comparing the held cube pixels.
  await expect.poll(() => page.locator('[data-dice-motion]').getAttribute('data-dice-motion')).toBe('idle');
  await page.waitForTimeout(500);
  const heldPixels = () => page.locator('.yz-dice-canvas').evaluate(canvas => {
    const el = canvas as HTMLCanvasElement, die = document.querySelector('[data-testid=die-0]')!.getBoundingClientRect();
    const area = el.getBoundingClientRect(), scale = el.width / area.width;
    return Array.from(el.getContext('2d')!.getImageData(Math.round((die.left-area.left)*scale), Math.round((die.top-area.top)*scale), Math.round(die.width*scale), Math.round(die.height*scale)).data);
  });
  const before = await heldPixels();
  await page.getByTestId('roll-dice').click();
  await expect(page.locator('[data-dice-motion=rolling]')).toBeVisible();
  expect(await heldPixels()).toEqual(before);
  const rerolled = structuredClone(held), view = Object.values(rerolled.view)[0] as unknown as GameSnapshot;
  rerolled.seq += 1; view.seq = rerolled.seq; view.roomData.rollCount = 2; view.roomData.phaseVersion += 1;
  view.roomData.dice = [data.roomData.dice[0], 3, 3, 4, 6];
  view.roomData.activityLog.push({ ...view.roomData.activityLog[0], id: 3, kind: 'roll', rollCount: 2, dice: [...view.roomData.dice] });
  channel!.send(JSON.stringify(rerolled));
  await expect(page.getByTestId('roll-dice')).toBeEnabled();
  expect(await heldPixels()).toEqual(before);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.locator('[data-particles]')).toHaveAttribute('data-particles', '0');
  await page.evaluate(() => { Reflect.deleteProperty(document, 'hidden'); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.locator('[data-dice-motion]')).toHaveAttribute('data-dice-motion', 'idle');
  await expect(page.getByTestId('score-moment')).toHaveCount(0);
  await page.goto('/');
  await expect(page.locator('.yz-dice-canvas,.yz-motion-particles')).toHaveCount(0);
});
