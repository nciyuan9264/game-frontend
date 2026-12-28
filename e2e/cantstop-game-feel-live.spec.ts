import { test, expect } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { CantStopRoomView } from '../src/api/generated/game-platform';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';

let server: ChildProcess | undefined, engine = '', buildDir = '';
test.beforeAll(async () => {
  test.setTimeout(120000);
  const backend = process.env.GAMEBUS_BACKEND_DIR || path.resolve('../game-platform');
  const parent = path.join(backend, '.artifacts'); mkdirSync(parent, { recursive: true });
  const sourceDir = mkdtempSync(path.join(parent, 'cantstop-motion-')); buildDir = mkdtempSync(path.join(tmpdir(), 'cantstop-motion-'));
  const binary = path.join(buildDir, 'engine'); copyFileSync(new URL('./harness/cantstop-preview.go', import.meta.url), path.join(sourceDir, 'main.go'));
  const env = { ...process.env, GOCACHE: '/tmp/gamebus-cantstop-go-cache', CANTSTOP_PREVIEW_ADDR: '127.0.0.1:0' }; delete env.GOROOT;
  try {
    await new Promise<void>((resolve, reject) => { const child = spawn('go', ['build', '-o', binary, './' + path.relative(backend, sourceDir)], { cwd: backend, env });
      let output = ''; child.stderr.on('data', chunk => { output += String(chunk); }); child.on('error', reject); child.on('exit', code => code === 0 ? resolve() : reject(new Error(output))); });
  } finally { rmSync(sourceDir, { recursive: true, force: true }); }
  server = spawn(binary, [], { env });
  engine = await new Promise<string>((resolve, reject) => { server!.stdout!.on('data', chunk => { const match = String(chunk).match(/CANTSTOP_PREVIEW_WS=(\S+)/); if (match) resolve(match[1]); }); server!.on('error', reject); server!.on('exit', code => reject(new Error(`engine exited ${code}`))); });
});
test.afterAll(() => { server?.kill(); if (buildDir) rmSync(buildDir, { recursive: true, force: true }); });

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`real engine: roll, advance, bank and automatically play AI at ${width}`, async ({ page }, info) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width, height });
    const fixtures = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-fixtures.json', import.meta.url), 'utf8')) as Record<string, CompositionSnapshot>;
    const snapshot = structuredClone(fixtures.cantstop); Object.values(snapshot.view)[0].playerId = 'preview-player';
    const game = await installCompositionGame(page, 'cantstop', { playSnapshot: snapshot }); game.startPlay();
    const views: CantStopRoomView[] = [], commands: string[] = [], gameSockets: string[] = [], otherSockets: string[] = [];
    await page.routeWebSocket('**', socket => {
      const url = new URL(socket.url());
      // createGameWebSocketURL uses /ws with this room and match. Keep Vite's
      // unrelated HMR connection live instead of starting a second game engine.
      if (url.pathname !== '/ws' || url.searchParams.get('roomID') !== game.roomID || url.searchParams.get('matchID') !== snapshot.matchID) {
        otherSockets.push(socket.url());
        socket.connectToServer();
        return;
      }
      gameSockets.push(socket.url());
      const upstream = new WebSocket(engine), pending: string[] = [];
      upstream.addEventListener('open', () => { for (const message of pending) upstream.send(message); pending.length = 0; });
      upstream.addEventListener('message', event => { const value = String(event.data), frame = JSON.parse(value) as { view?: { cantstop?: CantStopRoomView } }; if (frame.view?.cantstop) views.push(frame.view.cantstop); socket.send(value); });
      socket.onMessage(message => { const value = String(message); commands.push((JSON.parse(value) as { type: string }).type); if (upstream.readyState === WebSocket.OPEN) upstream.send(value); else pending.push(value); });
      socket.onClose(() => upstream.close());
    });
    try {
      await page.goto(`/game/cantstop/match?roomID=${game.roomID}`);
      const roll = page.getByTestId('cantstop-roll'); await expect(roll).toBeEnabled();
      expect(gameSockets).toHaveLength(1);
      await roll.click(); await expect.poll(() => views.at(-1)?.roomData.gameStatus).toBe('choose');
      await expect(page.locator('[data-cs-dice-motion]')).toHaveAttribute('data-cs-dice-motion', 'rolling');
      await expect(page.getByTestId('cantstop-option-0')).toBeEnabled(); await page.getByTestId('cantstop-option-0').click();
      await page.getByTestId('cantstop-advance').click();
      await expect.poll(() => views.at(-1)?.roomData.gameStatus).toBe('decide');
      const gain = views.at(-1)!.roomData.turnGain, runners = { ...views.at(-1)!.roomData.runners };
      expect(views.at(-1)!.playerData['preview-player'].savedStepCount).toBe(0);
      await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-cs-motion', 'advance');
      await page.screenshot({ path: info.outputPath('advance.png') });
      await page.getByTestId('cantstop-bank').click();
      await expect.poll(() => views.at(-1)?.roomData.gameStatus).toBe('banked');
      expect(views.at(-1)!.playerData['preview-player'].savedProgress).toEqual(runners);
      expect(views.at(-1)!.playerData['preview-player'].savedStepCount).toBe(gain);
      await expect(page.getByRole('button', { name: /下一位|交给|开始我的回合/ })).toHaveCount(0);
      await expect(page.getByTestId('cantstop-motion')).toHaveAttribute('data-cs-motion', 'bank');
      await page.screenshot({ path: info.outputPath('bank.png') });
      await expect.poll(() => { const d = views.at(-1)?.roomData; return d?.currentPlayer === 'preview-player' && d.turnNumber > 1 && d.gameStatus === 'roll'; }, { timeout: 90000 }).toBe(true);
      expect(commands).toEqual(['game_roll_dice', 'game_advance', 'game_bank']);
      expect(views.at(-1)!.roomData.activityLog.some(entry => entry.playerID !== 'preview-player' && entry.kind === 'advance')).toBe(true);
      expect(views.at(-1)!.playerData['preview-player'].savedProgress).toEqual(runners);
      expect(gameSockets).toHaveLength(1);
      await page.screenshot({ path: info.outputPath('automatic-next.png') });
    } finally {
      await info.attach('real-engine-observations', { contentType: 'application/json', body: JSON.stringify({ gameSockets, otherSockets, commands,
        frames: views.map(view => ({ seq: view.seq, turn: view.roomData.turnNumber, player: view.roomData.currentPlayer, phase: view.roomData.gameStatus,
          action: view.roomData.lastAction?.kind, saved: view.playerData['preview-player']?.savedStepCount })) }, null, 2) });
    }
  });
}
