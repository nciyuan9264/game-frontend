import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/yahtzee/model/session';
import { categories } from '../src/features/yahtzee/model/types';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';

test.describe.configure({ mode: 'parallel' });
const snapshots = JSON.parse(readFileSync(new URL('../src/features/dev-preview/yahtzee-fixtures.json', import.meta.url), 'utf8')) as Record<'play' | 'roll' | 'result', GameSnapshot>;
const longName = '松子布丁今天也很幸运';
function snapshot(state: 'play' | 'roll' | 'result', count: number, actor = 0): CompositionSnapshot {
  const view = structuredClone(snapshots[state]);
  const ids = view.roomData.playerOrder.slice(0, count);
  view.roomID = 'yahtzee_4659w80x0nam';
  view.roomData.playerOrder = ids;
  view.roomData.players = Object.fromEntries(ids.map(id => [id, view.roomData.players[id]]));
  view.roomData.players[view.playerId].displayName = 'N次元';
  if (ids[2]) view.roomData.players[ids[2]].displayName = longName;
  if (actor) { view.roomData.currentPlayer = ids[actor]; view.roomData.turnNumber = actor + 1; view.roomData.scoreOptions = []; }
  return { roomID: view.roomID, matchID: view.matchID, seq: view.seq, schemaVersion: 2, type: 'ROOM_SYNC', view: { yahtzee: view } } as CompositionSnapshot;
}
async function open(page: Page, state: 'play' | 'roll' | 'result', count: number, width: number, height: number, actor = 0) {
  await page.setViewportSize({ width, height });
  await page.clock.install({ time: new Date(Date.parse(snapshots.roll.roomData.turnDeadline) - 95_000) });
  const game = await installCompositionGame(page, 'yahtzee', { playSnapshot: snapshot(state, count, actor) });
  game.startPlay();
  await page.goto(`/game/yahtzee/match?roomID=${game.roomID}`);
  if (state === 'result') await page.getByRole('button', { name: '回顾完整计分卡', exact: true }).click();
  await expect(page.locator('[data-game-score-options]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const visibleRows = (page: Page, mobile = true) => page.locator(mobile ? '.yz-score-mobile .yz-scorecard>button' : '.yz-score-desktop .yz-scorecard>button');

for (const state of ['play', 'roll'] as const) for (const count of [1, 2, 3, 4]) {
  test(`B ${state} ${count} players: cards and bottom actions fit 393×695`, async ({ page }, info) => {
    await open(page, state, count, 393, 695);
    const rail = page.locator('[data-yz-player-rail]');
    await expect(rail.locator(':scope>button')).toHaveCount(count);
    await expect(page.locator('.yz-player-browse')).toHaveCount(0);
    await expect(page.getByText('左右滑动查看', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '下一组玩家', exact: true })).toHaveCount(0);
    if (count <= 2) {
      const widths = await rail.locator(':scope>button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width));
      const available = await rail.evaluate(node => {
        const style = getComputedStyle(node);
        return node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      });
      expect(widths.reduce((sum, width) => sum + width, 0) + (count - 1) * 8).toBeCloseTo(available, 0);
    } else {
      expect(await rail.evaluate(node => node.scrollWidth - node.clientWidth)).toBeGreaterThan(0);
    }
    for (const [name, rowCount] of [['点数区 6 项', 6], ['组合区 7 项', 7]] as const) {
      await page.getByRole('tab', { name, exact: true }).click();
      const rows = visibleRows(page);
      await expect(rows).toHaveCount(rowCount);
      await expect(rows.last()).toBeInViewport({ ratio: 1 });
      expect((await rows.first().boundingBox())!.height).toBeGreaterThanOrEqual(48);
      const spacing = await page.evaluate(() => {
        const tab = document.querySelector<HTMLElement>('.yz-score-tabs [role=tablist]')!;
        const pill = getComputedStyle(tab, '::before'), rect = tab.getBoundingClientRect();
        const top = parseFloat(pill.top), bottom = parseFloat(pill.bottom);
        const first = document.querySelector<HTMLElement>('.yz-score-mobile .yz-scorecard>button')!;
        const heading = document.querySelector<HTMLElement>('.yz-sheet-heading h2')!.getBoundingClientRect();
        return { painted: rect.height - top - bottom, target: tab.querySelector('[role=tab]')!.getBoundingClientRect().height,
          gap: first.getBoundingClientRect().top - rect.bottom + bottom,
          headingGap: rect.top + top - heading.bottom,
          rowGap: parseFloat(getComputedStyle(first.parentElement!).rowGap) };
      });
      expect(spacing.target).toBeGreaterThanOrEqual(44); expect(spacing.painted).toBeLessThanOrEqual(34);
      expect(spacing.gap).toBeCloseTo(spacing.rowGap, 0); expect(Math.abs(spacing.headingGap - spacing.rowGap)).toBeLessThan(1);
      if (count === 2 && name === '点数区 6 项') await page.screenshot({ path: info.outputPath('upper.png') });
    }
    const dice = await page.locator('.yz-dice-pane').boundingBox(), dock = await page.locator('.yz-match-actions').boundingBox();
    const roll = await page.getByTestId('roll-dice').boundingBox();
    expect(roll!.y).toBeGreaterThanOrEqual(dock!.y); expect(roll!.y).toBeGreaterThan(dice!.y + dice!.height);
    expect(roll!.height).toBeGreaterThanOrEqual(44); await expect(page.getByTestId('confirm-score')).toBeInViewport({ ratio: 1 });
    if (state === 'play') await expect(page.locator('.yz-score-mobile .lucide-lock-keyhole')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath('mobile.png') });
  });
}
for (const [width, height] of [[320, 568], [360, 640], [375, 695], [390, 844], [430, 932], [768, 844], [1024, 768], [1440, 900], [2560, 1440]]) {
  test(`B ${width}×${height}: score scroll leaves dice and actions fixed`, async ({ page }, info) => {
    await open(page, 'play', 4, width, height);
    if (width < 768) await page.getByRole('tab', { name: '组合区 7 项', exact: true }).click();
    const options = page.locator('[data-game-score-options]'), rows = visibleRows(page, width < 768);
    const before = await page.locator('.yz-match-actions').boundingBox();
    if (height >= 695) await expect(rows.last()).toBeInViewport({ ratio: 1 });
    await options.evaluate(node => { node.scrollTop = node.scrollHeight; });
    await expect(rows.last()).toBeInViewport({ ratio: 1 });
    expect(await page.locator('.yz-match-actions').boundingBox()).toEqual(before);
    await expect(page.getByTestId('roll-dice')).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath('responsive.png') });
  });
}
test('B player carousel opens full names, reviews a card and returns to own actions', async ({ page }, info) => {
  await open(page, 'roll', 4, 393, 695);
  const before = await page.locator('.yz-match-actions').boundingBox();
  const rail = page.locator('[data-yz-player-rail]'); await rail.focus(); await rail.press('ArrowRight');
  const card = page.getByRole('button', { name: `查看玩家 ${longName}`, exact: true });
  await expect(card).toBeInViewport({ ratio: 1 }); await card.click();
  const dialog = page.getByRole('dialog'); await expect(dialog.getByRole('heading', { name: longName })).toBeVisible();
  await page.screenshot({ path: info.outputPath('player.png') });
  await dialog.getByRole('button', { name: '查看计分卡', exact: true }).click();
  await expect(page.getByRole('button', { name: '回到我的计分卡', exact: true })).toBeVisible();
  await expect(page.getByTestId('confirm-score')).toHaveCount(0);
  await page.getByRole('button', { name: '回到我的计分卡', exact: true }).click();
  await expect(page.getByTestId('confirm-score')).toBeVisible();
  expect(await page.locator('.yz-match-actions').boundingBox()).toEqual(before);
});
test('B actual actor is distinct from own identity and starts visible at the rail end', async ({ page }, info) => {
  await open(page, 'roll', 4, 320, 568, 3);
  const actor = page.locator('[data-yz-player][aria-current=true]'); await expect(actor).toBeInViewport({ ratio: 1 });
  expect(await actor.getAttribute('data-yz-player')).not.toBe('preview-player');
  await expect(page.locator('[data-yz-player="preview-player"] em')).toHaveText('你');
  await expect(page.getByTestId('roll-dice')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '查看当前玩家', exact: true })).toBeInViewport();
  await page.screenshot({ path: info.outputPath('waiting.png') });
});
test('B dragging the player rail does not accidentally open a player or move the scene', async ({ page }) => {
  await open(page, 'roll', 4, 393, 695);
  const rail = page.locator('[data-yz-player-rail]'), bounds = await rail.boundingBox();
  const before = await page.locator('.yz-match-actions').boundingBox();
  await page.mouse.move(290, bounds!.y + 20); await page.mouse.down();
  await page.mouse.move(90, bounds!.y + 20, { steps: 10 }); await page.mouse.up();
  await expect.poll(() => rail.evaluate(node => node.scrollLeft)).toBeGreaterThan(60);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.locator('.yz-match-actions').boundingBox()).toEqual(before);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
});
test('B recorded totals remain unchanged during preview and cancelling a zero score', async ({ page }, info) => {
  await open(page, 'roll', 2, 393, 695);
  const totals = await page.locator('.yz-player-score').allTextContents();
  await page.getByRole('tab', { name: '组合区 7 项', exact: true }).click();
  await page.getByTestId('score-chance').filter({ visible: true }).click();
  await expect(page.getByTestId('confirm-score')).toBeEnabled();
  expect(await page.locator('.yz-player-score').allTextContents()).toEqual(totals);
  await page.screenshot({ path: info.outputPath('selected.png') });
  const zero = snapshots.roll.roomData.scoreOptions.find(option => option.score === 0)!;
  const upper = categories.slice(0, 6).some(category => category.id === zero.category);
  await page.getByRole('tab', { name: upper ? '点数区 6 项' : '组合区 7 项', exact: true }).click();
  await page.getByTestId(`score-${zero.category}`).filter({ visible: true }).click(); await page.getByTestId('confirm-score').click();
  const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: '再想一下', exact: true }).click(); await expect(dialog).toHaveCount(0);
  expect(await page.locator('.yz-player-score').allTextContents()).toEqual(totals);
});
test('B final score review mounts the card layout and shows recorded three-digit totals', async ({ page }, info) => {
  await open(page, 'result', 4, 393, 695);
  await expect(page.locator('[data-yz-player][aria-current=true]')).toHaveCount(0);
  await expect(page.locator('.yz-player-score').first()).toContainText(String(snapshots.result.playerData['preview-player'].summary.total));
  const rail = page.locator('[data-yz-player-rail]'); await rail.focus(); await rail.press('ArrowRight');
  await page.getByRole('button', { name: `查看玩家 ${longName}`, exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: longName })).toBeVisible();
  await dialog.getByRole('button', { name: '查看计分卡', exact: true }).click();
  await page.getByRole('tab', { name: '组合区 7 项', exact: true }).click();
  await expect(visibleRows(page).last()).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId('roll-dice')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('review.png') });
  await page.getByRole('button', { name: '返回结算', exact: true }).click();
  await expect(page.locator('[data-game-final-result]')).toBeVisible();
  await page.screenshot({ path: info.outputPath('result.png') });
});
for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`B ${width}: theme applies to all shared destinations and restores browser chrome`, async ({ page }, info) => {
    await page.setViewportSize({ width, height }); await installCompositionGame(page, 'yahtzee');
    await page.goto('/'); const previous = await page.locator('meta[name="theme-color"]').getAttribute('content');
    for (const route of ['', '/rankings', '/guide', '/me']) {
      await page.goto(`/game/yahtzee${route}`); await expect(page.locator('[data-game-public-page]')).toBeVisible();
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#fffaf2');
      expect(await page.locator('[data-game-shell]').evaluate(node => getComputedStyle(node).backgroundColor)).toBe('rgb(255, 250, 242)');
      await page.screenshot({ path: info.outputPath(`${route.slice(1) || 'lobby'}.png`) });
    }
    await page.getByRole('link', { name: '返回游戏首页', exact: true }).click();
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', previous!);
  });
}
test('B fullscreen loading retains light colors and a readable game mark', async ({ page }, info) => {
  await page.setViewportSize({ width: 393, height: 695 }); await installCompositionGame(page, 'yahtzee', { loading: true });
  await page.goto('/game/yahtzee/match?roomID=PREVIEW'); const loading = page.locator('[data-game-loading]');
  await expect(loading).toBeVisible(); await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#fffaf2');
  expect(await loading.evaluate(node => getComputedStyle(node).backgroundColor)).toBe('rgb(255, 250, 242)');
  await page.screenshot({ path: info.outputPath('loading.png') });
});
test('B small text stays readable on lavender cards, dice stage and selected tabs', async ({ page }) => {
  await open(page, 'roll', 2, 393, 695);
  const ratios = await page.evaluate(() => {
    const samples = [['.yz-player-top em', '.yz-current'], ['.yz-player-acting', '.yz-current'], ['.yz-dice-tip', '.yz-dice-pane'],
      ['.yz-score-tabs [aria-selected=true]', '.yz-score-tabs [role=tablist]', '::after'], ['[data-testid=confirm-score]', '[data-testid=confirm-score]']];
    const channels = (color: string) => color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const luminance = (values: number[]) => values.map(value => { const n = value / 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; }).reduce((sum, n, index) => sum + n * [.2126, .7152, .0722][index], 0);
    return samples.flatMap(([text, surface, pseudo]) => {
      const foreground = luminance(channels(getComputedStyle(document.querySelector(text)!).color));
      const style = getComputedStyle(document.querySelector(surface)!, pseudo);
      const backgrounds = style.backgroundImage.match(/rgba?\([^)]+\)/g) ?? [style.backgroundColor];
      return backgrounds.map(color => { const background = luminance(channels(color)); return (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05); });
    });
  });
  for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5);
});
test('B uses the system motion preference without showing a toggle', async ({ page }) => {
  await open(page, 'roll', 2, 1440, 900);
  await expect(page.getByRole('checkbox', { name: '减少动态效果', exact: true })).toHaveCount(0);
  await expect(page.getByText('减少动态效果', { exact: true })).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.yz-play')).toHaveClass(/yz-reduced/);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.yz-play')).not.toHaveClass(/yz-reduced/);
});
