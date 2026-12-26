import { test, expect } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { YahtzeeRoomView } from '../src/api/generated/game-platform';
let server: ChildProcess | undefined, buildDir = '', engine = '';
test.beforeAll(async () => {
  buildDir = mkdtempSync(path.join(tmpdir(), 'gamebus-yahtzee-live-'));
  const binary = path.join(buildDir, 'engine');
  const env = { ...process.env, GOCACHE: '/tmp/gamebus-yahtzee-go-cache', YAHTZEE_PREVIEW_ADDR: '127.0.0.1:0' }; delete env.GOROOT;
  await new Promise<void>((resolve, reject) => {
    const build = spawn('go', ['build', '-o', binary, './cmd/yahtzee-preview'], { cwd: process.env.GAMEBUS_BACKEND_DIR || '../game-platform', env });
    let output = ''; build.stderr.on('data', data => { output += String(data); }); build.on('error', reject); build.on('exit', code => code === 0 ? resolve() : reject(new Error(output)));
  });
  server = spawn(binary, [], { env });
  engine = await new Promise<string>((resolve, reject) => {
    server!.stdout!.on('data', data => { const match = String(data).match(/YAHTZEE_PREVIEW_WS=(\S+)/); if (match) resolve(match[1]); });
    server!.on('error', reject); server!.on('exit', code => reject(new Error(`preview exited: ${code}`)));
  });
});
test.afterAll(() => { server?.kill(); if (buildDir) rmSync(buildDir, { recursive: true, force: true }); });
for (const width of [1440, 390, 320]) {
  test(`real Yahtzee engine retains dice, confirms a score and advances AI at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : width < 768 ? 695 : 900 });
    const views: YahtzeeRoomView[] = [];
    page.on('websocket', socket => socket.on('framereceived', event => { const value = JSON.parse(String(event.payload)) as { view?: { yahtzee?: YahtzeeRoomView } }; if (value.view?.yahtzee) views.push(value.view.yahtzee); }));
    const params = new URLSearchParams({ __preview: '1', game: 'yahtzee', scene: 'play', controls: '0', roomID: 'PREVIEW-YAHTZEE', engine });
    await page.goto(`/game/yahtzee/match?${params}`);
    await page.getByTestId('roll-dice').click(); await expect.poll(() => views.at(-1)?.roomData.rollCount).toBe(1);
    const held = views.at(-1)!.roomData.dice[0]; await page.getByTestId('die-0').click();
    await expect.poll(() => views.at(-1)?.roomData.held[0]).toBe(true);
    await page.getByTestId('roll-dice').click(); await expect.poll(() => views.at(-1)?.roomData.rollCount).toBe(2);
    expect(views.at(-1)!.roomData.dice[0]).toBe(held);
    if (width < 768) await page.getByRole('tab', { name: '组合区 7 项', exact: true }).click();
    await page.getByTestId('score-chance').filter({ visible: true }).click();
    const expected = views.at(-1)!.roomData.dice.reduce((sum, n) => sum + n, 0);
    expect(views.at(-1)!.playerData['preview-player'].scores.chance).toBeUndefined();
    await page.screenshot({ path: test.info().outputPath('preview.png') });
    await page.getByTestId('confirm-score').click();
    await expect.poll(() => views.at(-1)?.playerData['preview-player'].scores.chance).toBe(expected);
    await expect.poll(() => { const d = views.at(-1)?.roomData; return d?.currentPlayer === 'preview-player' && d.turnNumber > 1; }, { timeout: 45000 }).toBe(true);
    expect(views.at(-1)!.roomData.activityLog.some(action => action.playerID !== 'preview-player' && action.kind === 'score')).toBe(true);
    expect(views.at(-1)!.roomData.rollCount).toBe(0);
    await page.screenshot({ path: `../.artifacts/yahtzee/live-engine-${width}.png` });
  });
}
