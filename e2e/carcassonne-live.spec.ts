import { test, expect } from '@playwright/test';
import type { CarcassonneRoomView } from '../src/api/generated/game-platform';
const engine = process.env.CARCASSONNE_PREVIEW_WS;
test.skip(!engine, 'Requires the local Carcassonne authority harness');
for (const [width, height] of [[1440, 900], [390, 844], [320, 568]]) {
 test(`Carcassonne ${width}: real placement, claim, AI and next turn`, async ({ page }) => {
  await page.setViewportSize({ width, height }); const views: CarcassonneRoomView[] = [];
  page.on('websocket', socket => socket.on('framereceived', event => { const value = JSON.parse(String(event.payload)) as { view?: { carcassonne?: CarcassonneRoomView } }; if (value.view?.carcassonne) views.push(value.view.carcassonne); }));
  const params = new URLSearchParams({ __preview: '1', game: 'carcassonne', scene: 'play', controls: '0', roomID: 'PREVIEW-CARCASSONNE', engine: engine! });
  await page.goto(`/game/carcassonne/match?${params}`);
  await expect(page.getByRole('button', { name: '选择候选 A', exact: true })).toBeVisible();
  const initial = views.at(-1)!; expect(initial.roomData.board).toHaveLength(1); expect(initial.playerData['preview-player'].score).toBe(0);
  await page.getByRole('button', { name: '选择候选 A', exact: true }).click();
  await expect(page.getByRole('button', { name: '确认地块', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: '确认地块', exact: true }).click();
  await expect(page.getByRole('button', { name: '跳过随从', exact: true })).toBeVisible();
  expect(views.at(-1)?.roomData.board).toHaveLength(2); expect(views.at(-1)?.roomData.gameStatus).toBe('place_meeple');
  const available = views.at(-1)!.roomData.claimOptions.find(option => option.available)!;
  const roles: Record<string,string> = {city:'骑士',road:'旅人',monastery:'修士',field:'农夫'};
  await page.getByRole('button', { name: `选择${roles[available.feature.kind]} ${available.feature.id}`, exact: true }).click();
  await page.getByRole('button', { name: '确认随从', exact: true }).click();
  await expect(page.getByRole('button', { name: '下一回合', exact: true })).toBeVisible();
  await page.screenshot({ path: `../.artifacts/carcassonne/live-score-${width}.png` });
  await page.getByRole('button', { name: '下一回合', exact: true }).click();
  await expect.poll(() => views.at(-1)?.roomData.currentPlayer === 'preview-player' && views.at(-1)?.roomData.turnNumber === 6 && views.at(-1)?.roomData.gameStatus === 'place_tile', { timeout: 45000 }).toBe(true);
  expect(views.at(-1)?.roomData.board).toHaveLength(6);
  await page.screenshot({ path: `../.artifacts/carcassonne/live-play-${width}.png` });
 });
}
