import { test, expect } from '@playwright/test';
import type { CascadiaRoomView } from '../src/api/generated/game-platform';

import { connectCascadia } from './helpers/cascadia';
import { clickMapCell } from './helpers/cascadia-map';

test.use({ hasTouch: true });

const engine = process.env.CASCADIA_PREVIEW_WS;
test.skip(!engine, 'Requires the local Cascadia authority harness');


for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`Cascadia ${width}: prepare, twenty real turns, AI, result and replay`, async ({ page }, testInfo) => {
    test.setTimeout(120000); await page.setViewportSize({ width, height }); const views: CascadiaRoomView[] = [];
    await connectCascadia(page, views, engine!); await page.goto('/game/cascadia/match?roomID=PREVIEW-CASCADIA');
    await page.getByRole('button', { name: '房间设置', exact: true }).click();
    await page.getByRole('button', { name: '选择动物计分卡', exact: true }).click();
    await page.getByRole('combobox', { name: '棕熊计分卡', exact: true }).click();
    await page.getByRole('option', { name: 'B', exact: true }).click();
    await page.getByRole('button', { name: '确认计分卡', exact: true }).click();
    await page.getByRole('button', { name: '关闭面板', exact: true }).click();
    await page.getByRole('button', { name: '开始旅程', exact: true }).click(); await page.getByRole('button', { name: /确认开局/ }).click();
    for (let turn = 1; turn <= 20; turn++) {
      await expect(page.getByRole('button', { name: '选择组合 1', exact: true })).toBeEnabled({ timeout: 15000 });
      await page.getByRole('button', { name: '选择组合 1', exact: true }).click();
      await clickMapCell(page, page.locator('.board-svg [data-hex=empty][role=button]').first());
      await expect(page.getByRole('tab', { name: '安置动物', exact: true })).toHaveAttribute('aria-selected', 'true');
      const animals = page.locator('.board-svg [data-hex=tile][role=button]');
      if (await animals.count()) await clickMapCell(page, animals.first()); else await page.getByRole('button', { name: '放归动物', exact: true }).click();
      await page.getByRole('button', { name: /^(确认回合|完成旅程)$/, exact: true }).click();
      await expect.poll(() => views.at(-1)?.playerData[views.at(-1)!.playerId].turns).toBe(turn);
      if (turn === 1) await testInfo.attach('first-turn.json', { body: JSON.stringify(views.at(-1)), contentType: 'application/json' });
    }
    await expect(page.locator('[data-game-final-result]')).toBeVisible({ timeout: 15000 });
    const final = views.at(-1)!; expect(final.roomData.cards.bear).toBe('B'); expect(final.roomData.completedTurns).toBe(80); expect(final.result?.reason).toBe('twenty_turns');
    for (const player of Object.values(final.playerData)) { expect(player.turns).toBe(20); expect(player.board).toHaveLength(23); }
    await page.screenshot({ path: testInfo.outputPath(`result-${width}.png`) });
    await page.getByRole('button', { name: '回看地图', exact: true }).click(); await expect(page.locator('.board-svg')).toBeVisible();
    await page.getByRole('button', { name: '结算', exact: true }).click();
    await page.getByRole('button', { name: '再来一局', exact: true }).click();
    await expect(page.getByRole('button', { name: '开始旅程', exact: true })).toBeVisible();
    await page.goto('/game/cascadia/replay/1001'); await expect(page.locator('.board-svg')).toBeVisible();
    await expect(page.getByText('只读回放', { exact: true })).toBeVisible();
    await expect(page.locator('.board-svg')).toHaveAttribute('aria-label', /的山野 · 六边形栖息地地图/);
    await page.getByRole('button', { name: '最终局面', exact: true }).click();
    await expect(page.locator('.board-svg [data-hex=tile]')).toHaveCount(23);
    await page.getByRole('button', { name: '适应地图', exact: true }).click();
    await expect.poll(() => page.locator('.board-svg').evaluate(svg => {
      const bounds = svg.getBoundingClientRect();
      const centers = [...svg.querySelectorAll<SVGGraphicsElement>('[data-hex=tile]')].map(cell => new DOMPoint(0, 0).matrixTransform(cell.getScreenCTM()!));
      const x = (Math.min(...centers.map(p => p.x)) + Math.max(...centers.map(p => p.x))) / 2;
      const y = (Math.min(...centers.map(p => p.y)) + Math.max(...centers.map(p => p.y))) / 2;
      return Math.max(Math.abs(x - bounds.left - bounds.width / 2), Math.abs(y - bounds.top - bounds.height / 2));
    })).toBeLessThanOrEqual(1);
    const map = await page.locator('.board-svg').boundingBox();
    const controls = await page.locator('[data-game-replay-controls]').boundingBox();
    expect(map!.y + map!.height).toBeLessThanOrEqual(controls!.y);
    expect(map!.height).toBeLessThanOrEqual(height * .65 + 1);
    await page.screenshot({ path: testInfo.outputPath(`replay-${width}.png`) });
    await testInfo.attach('final-authority.json', { body: JSON.stringify(final), contentType: 'application/json' });
  });
}
