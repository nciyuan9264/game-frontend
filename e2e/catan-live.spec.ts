import { expect, test } from '@playwright/test';
import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import type { CatanRoomView } from '../src/api/generated/game-platform';
let server: ChildProcess, directory: string, engine: string;
test.beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'catan-browser-'));
  const binary = join(directory, 'server'), env = { ...process.env };
  delete env.GOROOT;
  env.GOCACHE = '/tmp/gamebus-catan-go-cache';
  await promisify(execFile)('go', ['build', '-o', binary, './cmd/catan-preview'], { cwd: fileURLToPath(new URL('../../game-platform/', import.meta.url)), env });
  server = spawn(binary, [], { env: { ...env, CATAN_PREVIEW_ADDR: '127.0.0.1:0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  engine = await new Promise<string>((resolve, reject) => {
    let output = '';
    server.stdout?.on('data', chunk => { output += String(chunk); const match = output.match(/CATAN_PREVIEW_WS=(\S+)/); if (match) resolve(match[1]); });
    server.on('error', reject);
    server.on('exit', code => reject(new Error(`Catan preview exited ${code}`)));
  });
});
test.afterAll(async () => { server?.kill('SIGTERM'); if (directory) await rm(directory, { recursive: true, force: true }); });
for (const width of [1440, 390, 320]) {
  test(`Catan real engine builds, exchanges, buys and runs AI turns at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : width === 320 ? 568 : 844 });
    const views: CatanRoomView[] = [];
    page.on('websocket', socket => socket.on('framereceived', event => { const value = JSON.parse(String(event.payload)) as { type: string; view?: { catan?: CatanRoomView } }; if (value.type === 'ROOM_SYNC' && value.view?.catan) views.push(value.view.catan); }));
    const params = new URLSearchParams({ __preview: '1', game: 'catan', scene: 'play', controls: '0', roomID: 'PREVIEW-CATAN', engine });
    await page.goto(`/game/catan/match?${params}`);
    await expect(page.getByRole('button', { name: '建造道路', exact: true })).toBeVisible();
    const initial = views.at(-1)!;
    await page.getByRole('button', { name: '建造道路', exact: true }).click();
    await page.getByRole('button', { name: '选择候选 A', exact: true }).click();
    await page.getByRole('button', { name: '确认建造道路', exact: true }).click();
    await expect.poll(() => views.at(-1)?.self?.resources[0]).toBe(initial.self!.resources[0] - 1);
    expect(views.at(-1)?.self?.resources[1]).toBe(initial.self!.resources[1] - 1);
    expect(views.at(-1)?.playerData['preview-player'].roads).toBe(initial.playerData['preview-player'].roads + 1);
    await page.getByRole('button', { name: '取消建造', exact: true }).click();
    await page.getByRole('button', { name: width < 768 ? '交易' : '发起交易', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole('button', { name: '银行与港口', exact: true }).click();
    await page.getByRole('button', { name: '给出矿石', exact: true }).click();
    await page.getByRole('button', { name: '获得木材', exact: true }).click();
    const before = views.at(-1)!, ratio = before.roomData.portRatios[4];
    await page.getByRole('button', { name: /确认兑换/ }).click();
    await expect.poll(() => views.at(-1)?.self?.resources[4]).toBe(before.self!.resources[4] - ratio);
    expect(views.at(-1)?.self?.resources[0]).toBe(before.self!.resources[0] + 1);
    await page.getByRole('button', { name: '关闭面板', exact: true }).click();
    await page.getByRole('button', { name: '购买发展卡', exact: true }).click();
    const cardsBefore = views.at(-1)!.playerData['preview-player'].developmentCount;
    await page.getByRole('button', { name: '确认购买发展卡', exact: true }).click();
    await expect.poll(() => views.at(-1)?.playerData['preview-player'].developmentCount).toBe(cardsBefore + 1);
    await page.screenshot({ path: `../.artifacts/catan/live-engine-${width}.png` });
    const turnBefore = views.at(-1)!.roomData.turnNumber;
    await page.getByRole('button', { name: '结束回合', exact: true }).click();
    await page.getByRole('button', { name: '确认结束回合', exact: true }).click();
    await expect.poll(() => { const d = views.at(-1)?.roomData; return d?.currentPlayer === 'preview-player' && d.turnNumber > turnBefore && d.gameStatus === 'roll'; }, { timeout: 30000 }).toBe(true);
    expect(views.at(-1)?.roomData.gameStatus).toBe('roll');
  });
}

test('Catan starting placements and AI snake order reach the first real roll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const views: CatanRoomView[] = [];
  page.on('websocket', socket => socket.on('framereceived', event => { const value = JSON.parse(String(event.payload)) as { view?: { catan?: CatanRoomView } }; if (value.view?.catan) views.push(value.view.catan); }));
  const params = new URLSearchParams({ __preview: '1', game: 'catan', scene: 'opening', controls: '0', roomID: 'PREVIEW-CATAN', engine });
  await page.goto(`/game/catan/match?${params}`);
  for (let round = 0; round < 2; round += 1) {
    await expect(page.getByRole('button', { name: '选择候选 A', exact: true })).toBeVisible({ timeout: 30000 });
    const current = views.at(-1)!;
    const options = current.roomData.legalBuilds.filter(option => option.kind === 'settlement').slice(0, 6);
    const index = options.findIndex(option => current.roomData.board.vertices[option.target].hexes.some(id => current.roomData.board.tiles[id].resource >= 0));
    expect(index).toBeGreaterThanOrEqual(0);
    await page.getByRole('button', { name: `选择候选 ${String.fromCharCode(65 + index)}`, exact: true }).click();
    await page.getByRole('button', { name: '确认放置村庄', exact: true }).click();
    await expect(page.getByRole('button', { name: '确认放置道路', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '选择候选 A', exact: true }).click();
    await page.getByRole('button', { name: '确认放置道路', exact: true }).click();
  }
  await expect(page.getByRole('button', { name: '掷骰子', exact: true })).toBeVisible({ timeout: 30000 });
  expect(views.at(-1)?.playerData['preview-player'].settlements).toBe(2);
  expect(views.at(-1)?.playerData['preview-player'].roads).toBe(2);
  expect(views.at(-1)?.self?.resources.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  await page.screenshot({ path: '../.artifacts/catan/live-opening-390.png' });
});

test('Catan player quote waits for a real AI response and confirms only one trade', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const views: CatanRoomView[] = [];
  page.on('websocket', socket => socket.on('framereceived', event => { const value = JSON.parse(String(event.payload)) as { view?: { catan?: CatanRoomView } }; if (value.view?.catan) views.push(value.view.catan); }));
  const params = new URLSearchParams({ __preview: '1', game: 'catan', scene: 'play', controls: '0', roomID: 'PREVIEW-CATAN', engine });
  await page.goto(`/game/catan/match?${params}`);
  await expect(page.getByRole('button', { name: '交易', exact: true })).toBeVisible();
  const initial = views.at(-1)!;
  const placement = initial.roomData.activityLog.slice().reverse().find(event => event.kind === 'build_settlement' && event.playerID !== 'preview-player' && initial.roomData.board.vertices[event.target].hexes.some(id => initial.roomData.board.tiles[id].resource >= 0 && initial.roomData.board.tiles[id].resource !== 4))!;
  const resource = initial.roomData.board.vertices[placement.target].hexes.map(id => initial.roomData.board.tiles[id].resource).find(id => id >= 0 && id !== 4)!;
  const names = ['木材', '砖块', '羊毛', '麦子', '矿石'];
  await page.getByRole('button', { name: '交易', exact: true }).click();
  await page.getByRole('button', { name: '给出矿石', exact: true }).click();
  await page.getByRole('button', { name: `获得${names[resource]}`, exact: true }).click();
  await page.getByRole('button', { name: '增加给出数量', exact: true }).click();
  await page.getByRole('button', { name: '向其他船员发出报价', exact: true }).click();
  await expect.poll(() => !!views.at(-1)?.roomData.offer).toBe(true);
  expect(views.at(-1)?.self?.resources).toEqual(initial.self!.resources);
  const recipient = initial.roomData.players[placement.playerID].displayName;
  await expect(page.getByRole('button', { name: `与${recipient}成交`, exact: true })).toBeEnabled({ timeout: 15000 });
  expect(views.at(-1)?.self?.resources).toEqual(initial.self!.resources);
  await page.screenshot({ path: '../.artifacts/catan/live-trade-response-390.png' });
  await page.getByRole('button', { name: `与${recipient}成交`, exact: true }).click();
  await expect.poll(() => views.at(-1)?.self?.resources[4]).toBe(initial.self!.resources[4] - 2);
  expect(views.at(-1)?.self?.resources[resource]).toBe(initial.self!.resources[resource] + 1);
  expect(views.at(-1)?.roomData.offer).toBeFalsy();
});
