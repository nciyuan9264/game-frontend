import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/cantstop/model/session';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';
import { portrait } from './helpers/result-avatar';

const states = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')) as Record<string, { phase: string; view: CompositionSnapshot }[]>;
test.describe.configure({ mode: 'parallel' });

for (const [width, height, count, longNames] of [
  [320, 568, 3, false], [360, 800, 3, false], [390, 844, 3, false],
  [390, 640, 4, true], [700, 900, 3, false], [767, 900, 4, true],
  [768, 900, 3, false], [1024, 768, 4, true], [1440, 900, 3, false],
  [1920, 1080, 4, true], [2560, 1440, 3, false],
] as const) {
  test(`result identity and score columns ${width}×${height}, ${count} players${longNames ? ', long names' : ''}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    const snapshot = structuredClone(states.cantstop.find(state => state.phase === 'end')!.view);
    const data = snapshot.view.cantstop as unknown as GameSnapshot;
    const order = data.roomData.playerOrder.slice(0, count);
    data.roomData.playerOrder = order;
    order.forEach((id, index) => {
      const player = data.roomData.players[id];
      player.displayName = longNames ? `一位名字很长的登山玩家 ${index + 1} Long Player Name` : ['N次元', '阿橙', '小满', '阿青'][index];
      player.name = player.displayName; player.avatar = index === 0 ? portrait : ''; player.ai = index > 0;
    });
    const fixture = await installCompositionGame(page, 'cantstop', { playSnapshot: snapshot });
    fixture.startPlay();
    await page.goto(`/game/cantstop/match?roomID=${fixture.roomID}`);
    const result = page.locator('[data-game-final-result]');
    await expect(result).toBeVisible(); await page.evaluate(() => document.fonts.ready);
    const board = result.locator('.cs-result-board');
    const rows = board.locator('article');
    await expect(rows).toHaveCount(count);
    const geometry = await rows.evaluateAll(elements => elements.map(row => {
      const rect = (node: Element) => { const r = node.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
      const name = row.querySelector('div b')!;
      const headings = row.parentElement!.querySelectorAll('.cs-score-head > span');
      return { row: rect(row), rank: rect(row.children[0]), avatar: rect(row.children[1]), identity: rect(row.children[2]), name: rect(name), score: rect(row.children[3]), steps: rect(row.children[4]),
        scoreHeading: rect(headings[1]), stepsHeading: rect(headings[2]), nameSize: parseFloat(getComputedStyle(name).fontSize), nameFits: name.scrollWidth <= name.clientWidth + 1 };
    }));
    await info.attach('geometry.json', { body: JSON.stringify(geometry), contentType: 'application/json' });
    await board.screenshot({ path: info.outputPath('standings.png') });
    for (const row of geometry) {
      expect(row.avatar.left - row.rank.right, 'rank and avatar spacing').toBeGreaterThanOrEqual(7);
      expect(row.identity.left - row.avatar.right, 'avatar must not intrude into the name').toBeGreaterThanOrEqual(7);
      expect(row.score.left - row.identity.right, 'name and score spacing').toBeGreaterThanOrEqual(7);
      expect(Math.abs(row.avatar.width - row.avatar.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(row.score.right - row.scoreHeading.right), 'summit header alignment').toBeLessThanOrEqual(1);
      expect(Math.abs(row.steps.right - row.stepsHeading.right), 'steps header alignment').toBeLessThanOrEqual(1);
      expect(row.nameSize).toBeGreaterThanOrEqual(14);
      expect(row.row.height).toBeGreaterThanOrEqual(64);
      expect(row.steps.right).toBeLessThanOrEqual(row.row.right);
      if (!longNames) expect(row.nameFits, 'short names remain complete').toBe(true);
    }
    if (longNames) await expect(rows.first().locator('div b')).toHaveAttribute('title', /Long Player Name/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    expect(await board.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    const actions = result.locator('[data-game-final-result-actions]');
    await actions.scrollIntoViewIfNeeded();
    await expect(actions.getByRole('button', { name: '再来一场', exact: true })).toBeInViewport();
    await expect(actions.getByRole('button', { name: '查看终局棋盘', exact: true })).toBeInViewport();
    await page.screenshot({ path: info.outputPath('result-actions.png') });
  });
}
