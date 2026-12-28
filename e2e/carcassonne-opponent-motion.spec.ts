import { devices, expect, test as base, type Page, type WebSocketRoute } from '@playwright/test';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { CarcassonneRoomView } from '../src/api/generated/game-platform';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';

// Parallel Vite startup resolves a large module/font graph; production retains its 15-second scene readiness budget.
const initialSceneTimeout = process.env.PLAYWRIGHT_PRODUCTION === '1' ? 15_000 : 30_000;
interface Frame { schemaVersion: number; type: string; seq: number; roomID: string; matchID: string; view: { carcassonne: CarcassonneRoomView } }
async function interceptGameSocket(page: Page, frame: Frame) {
  const sockets = new Set<WebSocketRoute>();
  await page.routeWebSocket('**', socket => {
    const url = new URL(socket.url());
    if (url.pathname !== '/ws' || url.searchParams.get('roomID') !== frame.roomID || url.searchParams.get('matchID') !== frame.matchID) { socket.connectToServer(); return; }
    sockets.add(socket); socket.send(JSON.stringify(frame)); socket.onMessage(() => {}); socket.onClose(() => sockets.delete(socket));
  });
  return sockets;
}
let frames: { before: Frame; tile: Frame; meeple: Frame; next: Frame; nextPlacement: Frame }, server: ChildProcess, directory: string;
base.describe.configure({ mode: 'parallel' });
base.beforeAll(async () => {
  directory = mkdtempSync(path.join(tmpdir(), 'carca-opponent-'));
  const env = { ...process.env, GOCACHE: '/tmp/gamebus-carcassonne-geometry-go-cache' }; delete env.GOROOT;
  const binary = path.join(directory, 'authority');
  execFileSync('go', ['build', '-o', binary, './cmd/carcassonne-preview'], { cwd: process.env.GAMEBUS_BACKEND_DIR || '../game-platform', env, stdio: 'pipe' });
  server = spawn(binary, [], { env: { ...env, CARCASSONNE_PREVIEW_ADDR: '127.0.0.1:0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  const engine = await new Promise<string>((resolve, reject) => { let text = ''; server.stdout!.on('data', data => { text += String(data); const match = text.match(/CARCASSONNE_PREVIEW_WS=(\S+)/); if (match) resolve(match[1]); }); server.on('error', reject); });
  frames = await new Promise((resolve, reject) => {
    const socket = new WebSocket(engine), captured: Partial<typeof frames> = {}, sent = new Set<number>();
    const timer = setTimeout(() => { socket.close(); reject(new Error('The real AI did not complete its placement and claim')); }, 20_000);
    socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Authority websocket failed')); });
    socket.addEventListener('message', event => {
      const frame = JSON.parse(String(event.data)) as Frame; if (frame.type !== 'ROOM_SYNC') return;
      const room = frame.view.carcassonne.roomData;
      if (room.turnNumber === 1 && !sent.has(frame.seq)) {
        sent.add(frame.seq); let type: string, variant: string, body: unknown;
        if (room.gameStatus === 'place_tile') { type = 'game_place_tile'; variant = 'placeTile'; body = room.legalMoves[0]; }
        else if (room.gameStatus === 'place_meeple') { type = 'game_place_meeple'; variant = 'placeMeeple'; body = { feature: '', turnNumber: room.turnNumber }; }
        else { type = 'game_next_turn'; variant = 'nextTurn'; body = { turnNumber: room.turnNumber }; }
        socket.send(JSON.stringify({ type, commandID: crypto.randomUUID(), matchID: frame.matchID, payload: { carcassonne: { [variant]: body } } }));
      }
      if (room.turnNumber === 2) {
        if (room.gameStatus === 'place_tile') captured.before = frame;
        if (room.gameStatus === 'place_meeple') captured.tile = frame;
        if (room.gameStatus === 'turn_result') captured.meeple = frame;
      }
      if (room.turnNumber === 3 && room.gameStatus === 'place_tile') {
        captured.next = frame;
      }
      if (room.turnNumber === 3 && room.gameStatus === 'place_meeple') {
        captured.nextPlacement = frame; clearTimeout(timer); socket.close();
        if (!captured.before || !captured.tile || !captured.meeple || !captured.next) reject(new Error('Authority did not provide the complete AI turn'));
        else resolve(captured as typeof frames);
      }
    });
  });
  expect(frames.meeple.view.carcassonne.roomData.activityLog.some(action => action.turnNumber === 2 && action.kind === 'claim' && action.feature)).toBe(true);
});
base.afterAll(() => { server?.kill('SIGTERM'); if (directory) rmSync(directory, { recursive: true, force: true }); });

for (const browserName of ['chromium', 'webkit'] as const) {
  const test = base.extend({ page: async ({ playwright, baseURL }, use, info) => {
    const browser = await playwright[browserName].launch(browserName === 'webkit' && process.env.WEBKIT_EXECUTABLE_PATH ? { executablePath: process.env.WEBKIT_EXECUTABLE_PATH } : {});
    const context = await browser.newContext({ baseURL, serviceWorkers:'block', recordVideo:process.env.CARCASSONNE_RECORD_VIDEO==='1'?{dir:info.outputPath('video'),size:{width:390,height:844}}:undefined, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: 'no-preference', userAgent: browserName === 'webkit' ? devices['iPhone 13'].userAgent : devices['Pixel 5'].userAgent });
    const page = await context.newPage(), diagnostics = { console: [] as string[], pageErrors: [] as string[], responses: [] as { url: string; status: number }[], failedRequests: [] as { url: string; error: string | null }[] };
    page.on('console', message => diagnostics.console.push(`[${message.type()}] ${message.text()}`));
    page.on('pageerror', error => diagnostics.pageErrors.push(error.message));
    page.on('response', response => diagnostics.responses.push({ url: response.url(), status: response.status() }));
    page.on('requestfailed', request => diagnostics.failedRequests.push({ url: request.url(), error: request.failure()?.errorText ?? null }));
    try { await use(page); } finally {
      if (info.status !== info.expectedStatus) {
        await info.attach('browser-network-console.json', { body: JSON.stringify(diagnostics, null, 2), contentType: 'application/json' });
      }
      await browser.close();
    }
  } });
  test.describe(`${browserName} confirmed opponent motion`, () => {
    for (const [width, height] of [[320, 568], [390, 844]]) {
      test(`long identities cannot move the board on a player switch ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        const transport = await installCompositionGame(page, 'carcassonne', { playSnapshot: frames.before as unknown as CompositionSnapshot }); transport.startPlay();
        const sockets = await interceptGameSocket(page, frames.before);
        await page.goto(`/game/carcassonne/match?roomID=${frames.before.roomID}`); await expect(page.locator('.cc-map')).toBeVisible({ timeout: initialSceneTimeout }); await page.evaluate(() => document.fonts.ready);
        const before = await page.locator('.cc-map').boundingBox();
        const next = structuredClone(frames.next), actor = next.view.carcassonne.roomData.currentPlayer;
        // Profile metadata is projected; all rules, positions, actions and scores remain the engine's frame.
        next.view.carcassonne.roomData.players[actor].displayName = '连续建筑师名字用于验证玩家切换时的固定几何'.repeat(3);
        for (const socket of sockets) socket.send(JSON.stringify(next));
        await expect(page.locator('.cc-turn-line > span').first()).toContainText('连续建筑师名字');
        await expect(page.locator('.cc-turn-line > span').first()).toHaveAttribute('title', /连续建筑师名字/);
        const after = await page.locator('.cc-map').boundingBox();
        for (const property of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(after![property] - before![property])).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      });
    }
    for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
      test(`camera, tile and meeple flow while frames stay fixed ${width}×${height}`, async ({ page }, info) => {
        await page.setViewportSize({ width, height }); const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
        const transport = await installCompositionGame(page, 'carcassonne', { playSnapshot: frames.before as unknown as CompositionSnapshot }); transport.startPlay();
        const sockets = await interceptGameSocket(page, frames.before);
        const publish = (frame: Frame) => { for (const socket of sockets) socket.send(JSON.stringify(frame)); };
        await page.goto(`/game/carcassonne/match?roomID=${frames.before.roomID}`); await expect(page.locator('.cc-map')).toBeVisible({ timeout: initialSceneTimeout }); await page.evaluate(() => document.fonts.ready);
        const svg = page.locator('.cc-map-viewport > svg'), box = await svg.boundingBox();
        await page.mouse.move(box!.x + box!.width * .8, box!.y + box!.height / 2); await page.mouse.down();
        await page.mouse.move(box!.x + box!.width * .15, box!.y + box!.height / 2, { steps: 8 }); await page.mouse.up();
        await page.waitForTimeout(2300); // The explicit hand-control grace period must expire before an automatic follow.
        const original = await page.evaluate(() => {
          const rect = (selector: string) => { const r = document.querySelector(selector)!.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
          const matrix = (document.querySelector('.cc-map-viewport > svg > g') as SVGGraphicsElement).getScreenCTM()!;
          return { board: rect('.cc-map'), actions: rect('[data-game-board-actions]'), primary: rect('[data-carcassonne-action-footer]'), camera: [matrix.e, matrix.f, matrix.a] };
        });
        const tile = frames.tile.view.carcassonne.roomData.lastTile!, action = frames.meeple.view.carcassonne.roomData.activityLog.find(action => action.turnNumber === 2 && action.kind === 'claim' && action.feature)!;
        const sampling = page.evaluate(({ tileKey, claimKey, owner }) => new Promise<unknown[]>(resolve => {
          const samples: unknown[] = [];
          const sample = (time: number) => {
            const rect = (selector: string) => { const r = document.querySelector(selector)!.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
            const matrix = (document.querySelector('.cc-map-viewport > svg > g') as SVGGraphicsElement).getScreenCTM()!;
            const opacity = (selector: string) => document.querySelector(selector)?.getAttribute('opacity');
            samples.push({ time, board: rect('.cc-map'), actions: rect('[data-game-board-actions]'), primary: rect('[data-carcassonne-action-footer]'), camera: [matrix.e, matrix.f, matrix.a], kind: document.querySelector('.cc-map')?.getAttribute('data-carcassonne-motion'), phase: document.querySelector('.cc-map')?.getAttribute('data-carcassonne-motion-phase'), tile: opacity(`[data-board-tile="${tileKey}"] > [data-tile-arrival]`), meeple: opacity(`[data-board-meeple="${claimKey}"][data-meeple-owner="${owner}"] [data-meeple-arrival]`) });
            if (samples.length < 210) requestAnimationFrame(sample); else resolve(samples);
          }; requestAnimationFrame(sample);
        }), { tileKey: `${tile.x},${tile.y}`, claimKey: action.feature, owner: action.playerID });
        publish(frames.tile); await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion', 'tile');
        await page.waitForTimeout(160); publish(frames.meeple); await page.waitForTimeout(160); publish(frames.next);
        await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion-phase', 'arrival');
        await page.screenshot({ path: info.outputPath('tile-arriving.png') });
        await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion', 'meeple');
        await page.screenshot({ path: info.outputPath('meeple-arriving.png') });
        type Sample = { time: number; board: number[]; actions: number[]; primary: number[]; camera: number[]; kind: string; phase: string; tile: string | null; meeple: string | null };
        const samples = await sampling as Sample[];
        await info.attach('continuous-motion.json', { body: JSON.stringify({ original, samples }), contentType: 'application/json' });
        for (const sample of samples) for (const region of ['board', 'actions', 'primary'] as const) sample[region].forEach((value, index) => expect(Math.abs(value - original[region][index]), `${region}[${index}]`).toBeLessThanOrEqual(1));
        expect(samples.filter(sample => sample.phase === 'camera').length).toBeGreaterThan(8);
        expect(samples.filter(sample => sample.kind === 'tile' && Number(sample.tile) > .05 && Number(sample.tile) < .95).length).toBeGreaterThan(5);
        expect(samples.filter(sample => sample.kind === 'meeple' && Number(sample.meeple) > .05 && Number(sample.meeple) < .95).length).toBeGreaterThan(5);
        const cameraSamples = samples.filter(sample => sample.phase === 'camera');
        expect(new Set(cameraSamples.map(sample => sample.camera[0].toFixed(2))).size).toBeGreaterThan(8);
        const end = samples.at(-1)!;
        expect(end.camera[2]).toBeCloseTo(original.camera[2], 8);
        expect(end.tile).toBe('1'); expect(end.meeple).toBe('1');
        await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion', 'idle');
        const center = await svg.locator(':scope > g').evaluate((g, tile) => {
          const point = new DOMPoint(tile.x * 72 + 36, tile.y * 72 + 36).matrixTransform((g as SVGGraphicsElement).getScreenCTM()!); const rect = g.closest('svg')!.getBoundingClientRect();
          return Math.max(Math.abs(point.x - rect.x - rect.width / 2), Math.abs(point.y - rect.y - rect.height / 2));
        }, tile);
        expect(center).toBeLessThan(1); expect(errors).toEqual([]);
        await page.screenshot({ path: info.outputPath('settled-opponent.png') });
      });
    }
    test('a genuine 26-tile midgame follows the new tile without remounting existing terrain', async ({ page }, info) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const fixtures = JSON.parse(readFileSync(new URL('../src/features/dev-preview/carcassonne-fixtures.json', import.meta.url), 'utf8'));
      const observer = fixtures.play.roomData.playerOrder.find((id: string) => id !== fixtures.play.roomData.currentPlayer && !fixtures.play.roomData.players[id].ai);
      const wrap = (view: CarcassonneRoomView & { roomID: string; matchID: string; seq: number }): Frame => ({ schemaVersion: 2, type: 'ROOM_SYNC', roomID: view.roomID, matchID: view.matchID, seq: view.seq, view: { carcassonne: { ...view, playerId: observer } } });
      const before = wrap(fixtures.play), after = wrap(fixtures.meeple), scored = wrap(fixtures.round);
      const transport = await installCompositionGame(page, 'carcassonne', { playSnapshot: before as unknown as CompositionSnapshot }); transport.startPlay();
      const sockets = await interceptGameSocket(page, before);
      await page.goto(`/game/carcassonne/match?roomID=${before.roomID}`);
      await expect(page.locator('[data-board-tile]')).toHaveCount(26, { timeout: initialSceneTimeout }); await page.evaluate(() => document.fonts.ready);
      const svg = page.locator('.cc-map-viewport > svg'), box = await svg.boundingBox();
      await page.locator('[data-board-tile="0,0"] .tile-art').evaluate(element => { (window as unknown as { originalTerrain: Element }).originalTerrain = element; });
      await page.mouse.move(box!.x + box!.width * .8, box!.y + box!.height / 2); await page.mouse.down(); await page.mouse.move(box!.x + box!.width * .15, box!.y + box!.height / 2, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(2300);
      const bounds = await page.locator('.cc-map').boundingBox();
      for (const socket of sockets) socket.send(JSON.stringify(after));
      await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion', 'tile');
      await page.waitForTimeout(150); for (const socket of sockets) socket.send(JSON.stringify(scored));
      await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion', 'idle');
      await expect(page.locator('[data-board-tile]')).toHaveCount(27);
      expect(await page.locator('.cc-map').boundingBox()).toEqual(bounds);
      expect(await page.locator('[data-board-tile="0,0"] .tile-art').evaluate(element => element === (window as unknown as { originalTerrain: Element }).originalTerrain)).toBe(true);
      await page.screenshot({ path: info.outputPath('large-map-settled.png') });
    });
    test('hand control, hidden pages and reduced motion settle without replaying history', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const transport = await installCompositionGame(page, 'carcassonne', { playSnapshot: frames.before as unknown as CompositionSnapshot }); transport.startPlay();
      const sockets = await interceptGameSocket(page, frames.before);
      const publish = (frame: Frame) => { for (const socket of sockets) socket.send(JSON.stringify(frame)); };
      await page.goto(`/game/carcassonne/match?roomID=${frames.before.roomID}`); const svg = page.locator('.cc-map-viewport > svg'), camera = () => svg.locator(':scope > g').getAttribute('transform');
      await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion', 'idle', { timeout: initialSceneTimeout });
      const box = await svg.boundingBox(); await page.mouse.move(box!.x + box!.width * .8, box!.y + box!.height / 2); await page.mouse.down(); await page.mouse.move(box!.x + 20, box!.y + box!.height / 2, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(2300);
      publish(frames.tile); await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion-phase', 'camera');
      await page.mouse.move(box!.x + 40, box!.y + 60); await page.mouse.down(); await page.mouse.move(box!.x + 90, box!.y + 80, { steps: 5 }); await page.waitForTimeout(2300);
      const manuallyMoved = await camera(); publish(frames.meeple); await page.waitForTimeout(1100); expect(await camera()).toBe(manuallyMoved);
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
      await page.mouse.up();
      publish(frames.next); await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion', 'idle');
      await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: false }); document.dispatchEvent(new Event('visibilitychange')); });
      await page.waitForTimeout(400); expect(await camera()).toBe(manuallyMoved);
      // Make the next genuine placement offscreen; a readable placement intentionally needs no pan.
      for (let drag = 0; drag < 2; drag++) {
        await page.mouse.move(box!.x + box!.width * .9, box!.y + box!.height / 2); await page.mouse.down();
        await page.mouse.move(box!.x + box!.width * .1, box!.y + box!.height / 2, { steps: 8 }); await page.mouse.up();
        await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      }
      await page.waitForTimeout(2300);
      publish(frames.nextPlacement); await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion-phase', 'camera');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.reload(); await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion', 'idle'); const reducedCamera = await camera();
      publish(frames.tile); publish(frames.meeple); await page.waitForTimeout(100);
      await expect(page.locator('.cc-map')).toHaveAttribute('data-carcassonne-motion', 'idle'); expect(await camera()).toBe(reducedCamera);
      expect(await page.locator('[data-tile-arrival]').evaluateAll(elements => elements.every(element => element.getAttribute('opacity') === '1'))).toBe(true);
    });
  });
}
