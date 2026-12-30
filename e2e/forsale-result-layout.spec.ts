import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';
import type { ForSaleRoomView } from '../src/api/generated/game-platform';

const states = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')).forsale as { key: string; view: CompositionSnapshot }[];
test.describe.configure({ mode: 'parallel' });
for (const count of [3, 4, 6]) for (const [width, height] of [[320, 568], [360, 800], [390, 844], [767, 760], [768, 900], [1440, 900], [2560, 1440]]) {
  test(`${count} buyers retain readable wealth and aligned identity at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const snapshot = structuredClone(states.find(state => state.key === 'end')!.view);
    const view = snapshot.view.forSale as unknown as ForSaleRoomView;
    const ids = view.roomData.playerOrder.slice(0, count);
    view.roomData.playerOrder = ids;
    view.roomData.players = Object.fromEntries(ids.map(id => [id, view.roomData.players[id]]));
    view.playerData = Object.fromEntries(ids.map(id => [id, view.playerData[id]]));
    view.result = Object.fromEntries(ids.map((id, index) => [id, {
      ...view.result![id], rank: index + 1, winner: index === 0,
      chequeTotal: index === 0 ? 145 : 75 - index * 10,
      coins: index === 0 ? 25 : 5,
      total: index === 0 ? 170 : 80 - index * 10,
    }]));
    view.roomData.players[ids[0]].displayName = '一位名字特别长的周末房产买家';
    const runtime = await installCompositionGame(page, 'forsale', { playSnapshot: snapshot });
    runtime.startPlay();
    await page.goto(`/game/forsale/match?roomID=${runtime.roomID}`);
    const result = page.getByTestId('forsale-results');
    await expect(result).toBeVisible(); await page.evaluate(() => document.fonts.ready);
    const rows = page.locator('[data-fs-result-row]');
    await expect(rows).toHaveCount(count);
    for (const row of await rows.all()) {
      await row.scrollIntoViewIfNeeded();
      const geometry = await row.evaluate(node => {
        const rect = (selector: string) => { const r = node.querySelector(selector)!.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
        const row = node.getBoundingClientRect();
        return { row: { left: row.left, right: row.right, top: row.top, bottom: row.bottom },
          avatar: rect('[data-game-avatar]'), name: rect('.fs-result-name'), player: rect('.fs-result-player'), total: rect('.fs-result-total'),
          amounts: ['.fs-result-cheques > span', '.fs-result-coins > span', '.fs-result-total > span'].map(rect),
          overflow: node.scrollWidth - node.clientWidth };
      });
      expect(geometry.overflow).toBeLessThanOrEqual(1);
      expect(Math.abs((geometry.avatar.top + geometry.avatar.bottom) / 2 - (geometry.name.top + geometry.name.bottom) / 2)).toBeLessThanOrEqual(1);
      expect(geometry.name.left).toBeGreaterThanOrEqual(geometry.avatar.right + 7);
      expect(geometry.total.left).toBeGreaterThanOrEqual(geometry.player.right + 7);
      expect(geometry.amounts[0].right).toBeLessThanOrEqual(geometry.amounts[1].left - 3);
      for (const amount of geometry.amounts) {
        expect(amount.left).toBeGreaterThanOrEqual(geometry.row.left);
        expect(amount.right).toBeLessThanOrEqual(geometry.row.right + 1);
        expect(amount.bottom).toBeLessThanOrEqual(geometry.row.bottom + 1);
      }
      await expect(row.locator('[data-game-avatar]')).toBeVisible();
      expect(await row.locator('.fs-result-total').evaluate(node => parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(17);
      if (width < 768) {
        await expect(row.locator('.fs-result-cheques > small')).toBeVisible();
        await expect(row.locator('.fs-result-coins > small')).toBeVisible();
        await expect(row.locator('.fs-result-total > small')).toBeVisible();
      }
    }
    await expect(rows.first().locator('.fs-result-total')).toContainText('$170,000');
    await expect(rows.first().locator('.fs-result-name b')).toHaveAttribute('title', /一位名字特别长的周末房产买家/);
    await page.locator('.fs-ranking').screenshot({ path: testInfo.outputPath('wealth-ranking.png') });
    await result.locator('[data-game-final-result-actions]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath('final-wealth.png') });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1);
    const review = result.locator('[data-game-final-result-actions]').getByRole('button', { name: '查看终局牌桌' });
    await review.scrollIntoViewIfNeeded(); await review.click();
    await expect(page.locator('[data-fs-board]')).toBeVisible();
  });
}
