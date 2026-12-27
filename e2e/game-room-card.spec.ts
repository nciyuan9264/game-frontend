import { test, expect, type Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';

test.describe.configure({ mode: 'parallel' });
const snapshots = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-fixtures.json', import.meta.url), 'utf8')) as Record<string, CompositionSnapshot>;
const acquireBaseline = JSON.parse(readFileSync(new URL('./fixtures/acquire-ui-baseline.json', import.meta.url), 'utf8')) as {
  rows: { version: string; width: number; scene: string; card: { bg: string; padding: string }; title: { color: string }; action: { bg: string; color: string } }[];
};
const colors = (card: Locator) => card.evaluate(node => {
  const style = getComputedStyle(node), title = getComputedStyle(node.querySelector('h3')!), button = getComputedStyle(node.querySelector('button')!);
  return { background: style.background, padding: style.padding, title: title.color, actionBackground: button.background, actionColor: button.color };
});

for (const game of gameCatalog) for (const width of [320, 1440, ...(['yahtzee', 'acquire', 'cantstop'].includes(game.key) ? [390, 768, 2560] : [])]) {
  test(`${game.key} ${width}: room status stays at the right and hover retains its theme`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width < 768 ? width === 320 ? 568 : 844 : width === 2560 ? 1440 : 900 });
    const roomID = `${game.key}_wb976n8gb01d`, snapshot = structuredClone(snapshots[game.key]); snapshot.roomID = roomID;
    const fixture = await installCompositionGame(page, game.key, { playSnapshot: snapshot }); fixture.startPlay();
    await page.goto(`/game/${game.key}`);
    const card = page.locator('[data-game-room-card]').first(); await expect(card).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await card.scrollIntoViewIfNeeded();
    const title = card.locator('h3'), status = card.locator('[data-game-room-card-status]');
    await expect(title).toHaveAttribute('title', roomID); await expect(status).toBeVisible();
    const geometry = await card.evaluate(node => {
      const rect = node.getBoundingClientRect(), heading = node.querySelector('[data-game-room-card-heading]')!, badge = node.querySelector('[data-game-room-card-status]')!, name = node.querySelector('h3')!;
      const s = getComputedStyle(node), h = heading.getBoundingClientRect(), b = badge.getBoundingClientRect(), n = name.getBoundingClientRect();
      return { display: getComputedStyle(heading).display, badgeRight: b.right, innerRight: rect.right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth),
        badgeTop: b.top, headingTop: h.top, titleRight: n.right, badgeLeft: b.left, overflow: getComputedStyle(name).textOverflow,
        overflowWidth: node.scrollWidth - node.clientWidth };
    });
    expect(geometry.display).toBe('flex'); expect(geometry.overflow).toBe('ellipsis');
    expect(Math.abs(geometry.badgeRight - geometry.innerRight)).toBeLessThan(1);
    expect(Math.abs(geometry.badgeTop - geometry.headingTop)).toBeLessThanOrEqual(2);
    expect(geometry.titleRight).toBeLessThan(geometry.badgeLeft);
    expect(geometry.overflowWidth).toBeLessThanOrEqual(1);
    const before = await colors(card), box = await card.boundingBox(), badgeBox = await status.boundingBox();
    if (game.key === 'acquire' && (width === 1440 || width === 390)) {
      const original = acquireBaseline.rows.find(row => row.version === 'original' && row.width === width && row.scene === 'lobby')!;
      expect(before).toEqual({ background: original.card.bg, padding: original.card.padding, title: original.title.color, actionBackground: original.action.bg, actionColor: original.action.color });
    }
    if (game.key !== 'acquire') {
      const capacityColor = await card.locator(':scope > div:last-child b').evaluate(node => getComputedStyle(node).color);
      expect(capacityColor).toBe(before.title);
    }
    await card.hover({ position: { x: 4, y: 4 } });
    if (game.key !== 'acquire') await expect.poll(async () => (await colors(card)).background).toBe(before.background);
    else await expect.poll(async () => (await colors(card)).background).not.toBe(before.background);
    expect((await colors(card)).title).toBe(before.title);
    expect(await card.boundingBox()).toEqual(box); expect(await status.boundingBox()).toEqual(badgeBox);
    if (['yahtzee', 'acquire', 'cantstop'].includes(game.key)) await card.screenshot({ path: info.outputPath('hover.png') });
    const button = card.locator('button'); await button.hover();
    if (game.key !== 'acquire') await expect.poll(async () => (await colors(card)).actionColor).toBe(before.actionColor);
    await button.focus(); expect(await card.boundingBox()).toEqual(box);
    await page.mouse.down(); expect(await card.boundingBox()).toEqual(box);
    await page.mouse.move(0, 0); await page.mouse.up();
    if (['yahtzee', 'acquire', 'cantstop'].includes(game.key)) await card.screenshot({ path: info.outputPath('room.png') });
  });
}
