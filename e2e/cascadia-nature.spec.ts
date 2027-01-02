import { test, expect } from '@playwright/test';
import type { CascadiaRoomView } from '../src/api/generated/game-platform';
import { animalNames } from '../src/features/cascadia/model/types';
import { connectCascadia } from './helpers/cascadia';
import { clickMapCell } from './helpers/cascadia-map';

test.use({ hasTouch: true });

const engine = process.env.CASCADIA_PREVIEW_WS;
test.skip(!engine, 'Requires the local Cascadia authority harness');

test('Cascadia real nature tokens: earn, combine and refresh', async ({ page }, testInfo) => {
  test.setTimeout(90000); await page.setViewportSize({ width: 390, height: 844 });
  let latest: CascadiaRoomView | undefined;
  page.on('websocket', socket => socket.on('framereceived', frame => {
    const message = JSON.parse(String(frame.payload)) as { view?: { cascadia?: CascadiaRoomView } };
    if (message.view?.cascadia) latest = message.view.cascadia;
  }));
  await connectCascadia(page, [], engine!); await page.goto('/game/cascadia/match?roomID=PREVIEW-CASCADIA');
  await page.getByRole('button', { name: '开始旅程', exact: true }).click(); await page.getByRole('button', { name: /确认开局/ }).click();
  for (let turn = 0; turn < 18; turn++) {
    await expect(page.getByRole('button', { name: '选择组合 1', exact: true })).toBeEnabled();
    const view = latest!, mine = view.playerData[view.playerId]; if (mine.nature >= 2) break;
    const market = view.roomData;
    let index = market.marketTiles.findIndex((tile, i) => tile.habitats.length === 1 && tile.wildlife.includes(market.marketAnimals[i]));
    if (index < 0) index = market.marketAnimals.findIndex(animal => mine.board.some(cell => !cell.animal && cell.habitats.length === 1 && cell.wildlife.includes(animal)));
    if (index < 0) index = Math.max(0, market.marketTiles.findIndex(tile => tile.habitats.length === 1));
    await page.getByRole('button', { name: `选择组合 ${index + 1}`, exact: true }).click();
    const point = market.legalPlacements[0], animal = market.marketAnimals[index], tile = market.marketTiles[index];
    await clickMapCell(page, page.locator('.board-svg [data-hex=empty][role=button]').first());
    const targets = [...mine.board, { ...tile, ...point }].filter(cell => !('animal' in cell && cell.animal) && cell.wildlife.includes(animal));
    const target = targets.find(cell => cell.habitats.length === 1) ?? targets[0];
    if (target) {
      await clickMapCell(page, page.getByRole('button', { name: `安置${animalNames[animal]} ${target.q},${target.r}`, exact: true }));
    } else await page.getByRole('button', { name: '放归动物', exact: true }).click();
    await page.getByRole('button', { name: /^(确认回合|完成旅程)$/, exact: true }).click();
    await expect.poll(() => latest?.playerData[latest.playerId].turns).toBe(turn + 1);
  }
  await expect(page.getByRole('button', { name: '选择组合 1', exact: true })).toBeEnabled();
  const beforeMix = latest!.playerData[latest!.playerId].nature; expect(beforeMix).toBeGreaterThanOrEqual(2);
  await page.getByRole('button', { name: '使用标记', exact: true }).click();
  await page.getByRole('button', { name: '自由组合栖地 1', exact: true }).click(); await page.getByRole('button', { name: '自由组合动物 2', exact: true }).click();
  await page.getByRole('button', { name: '继续规划这组组合', exact: true }).click();
  await clickMapCell(page, page.locator('.board-svg [data-hex=empty][role=button]').first()); await page.getByRole('button', { name: '放归动物', exact: true }).click();
  await page.getByRole('button', { name: /^(确认回合|完成旅程)$/, exact: true }).click();
  await expect(page.getByRole('button', { name: '选择组合 1', exact: true })).toBeEnabled();
  expect(latest!.playerData[latest!.playerId].nature).toBe(beforeMix - 1);
  const turns = latest!.roomData.completedTurns, board = latest!.playerData[latest!.playerId].board;
  await page.getByRole('button', { name: '使用标记', exact: true }).click(); await page.getByRole('button', { name: '重抽动物 1', exact: true }).click();
  await page.getByRole('button', { name: '消耗 1 枚，重抽所选动物', exact: true }).click();
  await expect.poll(() => latest?.playerData[latest.playerId].nature).toBe(beforeMix - 2);
  expect(latest!.roomData.completedTurns).toBe(turns); expect(latest!.playerData[latest!.playerId].board).toEqual(board);
  await testInfo.attach('nature-authority.json', { body: JSON.stringify(latest), contentType: 'application/json' });
  await page.screenshot({ path: testInfo.outputPath('nature-after-refresh.png') });
});
