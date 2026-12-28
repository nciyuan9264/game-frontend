import { devices, expect, test as base } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { CarcassonneRoomView } from '../src/api/generated/game-platform';

// Parallel Vite startup resolves a large module/font graph; production retains its 15-second scene readiness budget.
const initialSceneTimeout = process.env.PLAYWRIGHT_PRODUCTION === '1' ? 15_000 : 30_000;
type Frame = { schemaVersion: number; type: string; roomID: string; matchID: string; seq: number; view: { carcassonne: CarcassonneRoomView } };
const scenarios: { key: string; view: Frame }[] = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')).carcassonne;
const initial = scenarios.find(state => state.key === 'place_tile')!.view;
const self = initial.view.carcassonne.playerId;
function frameFor(key: string, seq: number) {
  const frame = structuredClone(scenarios.find(state => state.key === key)!.view);
  Object.assign(frame, { roomID: initial.roomID, matchID: initial.matchID, seq });
  // Keep the authenticated observer while using the plugin's actual board/regions.
  frame.view.carcassonne.playerId = self;
  return frame;
}

for (const browserName of ['chromium', 'webkit'] as const) {
  const test = base.extend({ page: async ({ playwright, baseURL }, use, info) => {
    const browser = await playwright[browserName].launch(browserName === 'webkit' && process.env.WEBKIT_EXECUTABLE_PATH ? { executablePath: process.env.WEBKIT_EXECUTABLE_PATH } : {});
    const context = await browser.newContext({ baseURL, serviceWorkers:'block', reducedMotion:'reduce', hasTouch: true, isMobile: true, deviceScaleFactor: 1,
      userAgent: browserName === 'webkit' ? devices['iPhone 13'].userAgent : devices['Pixel 5'].userAgent });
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
  test.describe(`${browserName} Carcassonne stable board`, () => {
  for (const [width, height] of [[320, 568], [360, 800], [390, 844], [390, 640], [390, 430]]) {
    test(`native village and stable same-page steps ${width}×${height}`, async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(({ frame }) => {
        const NativeWebSocket = window.WebSocket;
        let current: FixtureSocket;
        let pending: string | undefined;
        class FixtureSocket {
          static CONNECTING = 0; static OPEN = 1; static CLOSED = 3;
          readyState = 0;
          onopen: ((event: Event) => void) | null = null;
          onmessage: ((event: MessageEvent) => void) | null = null;
          onclose: ((event: CloseEvent) => void) | null = null;
          constructor() { current = this; setTimeout(() => { this.readyState = 1; this.onopen?.(new Event('open')); this.onmessage?.(new MessageEvent('message', { data: JSON.stringify(frame) })); }); }
          send(message: string) { const command = JSON.parse(message); if (command.commandID) pending = command.commandID; }
          close() { this.readyState = 3; this.onclose?.(new CloseEvent('close', { code: 1000, wasClean: true })); }
        }
        window.WebSocket = new Proxy(NativeWebSocket, { construct(Target, args) {
          const url = new URL(String(args[0]), location.href);
          if (url.pathname !== '/ws' || url.searchParams.get('roomID') !== frame.roomID || url.searchParams.get('matchID') !== frame.matchID) return Reflect.construct(Target, args);
          return new FixtureSocket();
        } });
        (window as unknown as { publishCarcassonneFrame: (value: typeof frame) => void }).publishCarcassonneFrame = value => {
          if (pending) { current.onmessage?.(new MessageEvent('message', { data: JSON.stringify({ schemaVersion: 2, type: 'COMMAND_RESULT', roomID: value.roomID, matchID: value.matchID, seq: value.seq, commandID: pending, accepted: true }) })); pending = undefined; }
          current.onmessage?.(new MessageEvent('message', { data: JSON.stringify(value) }));
        };
      }, { frame: initial });
      await page.route('**/platform/**', route => {
        const path = new URL(route.request().url()).pathname;
        const room = initial.view.carcassonne.roomData;
        let data: unknown = { completed: true, options: [] };
        if (path.endsWith('/auth/profile')) data = { user_id: self, display_name: '测试玩家', email: 'preview@gamebus.online', roles: ['player'], avatar: '' };
        if (path.includes('/rooms/')) data = { roomID: initial.roomID, gameType: 'carcassonne', status: 'playing', visibility: 'private', ownerUserID: self, ownerPlayerID: self, maxPlayers: 5, playerCount: room.playerOrder.length, currentMatchID: initial.matchID, currentMatchStatus: 'running', nextRoundNo: 2, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), players: Object.values(room.players), metrics: {} };
        return route.fulfill({ json: { status_code: 0, message: 'ok', data } });
      });
      await page.goto(`/game/carcassonne/match?roomID=${initial.roomID}`);
      const svg = page.locator('.cc-map-viewport > svg');
      await expect(svg.locator('.tile-art')).toHaveCount(initial.view.carcassonne.roomData.board.length, { timeout: initialSceneTimeout });
      await page.evaluate(() => document.fonts.ready);
      await expect(svg.locator('foreignObject')).toHaveCount(0);
      // Rasterize the same native art with this browser to catch blank SVG/paint failures.
      const painted = await svg.locator('.tile-art').first().evaluate(async element => {
        const clone = element.cloneNode(true) as SVGSVGElement;
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); clone.setAttribute('width', '100'); clone.setAttribute('height', '100'); clone.removeAttribute('x'); clone.removeAttribute('y');
        const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
        try {
          const img = new Image(); await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('Village SVG failed to paint')); img.src = url; });
          const canvas = document.createElement('canvas'); canvas.width = 100; canvas.height = 100;
          const ctx = canvas.getContext('2d')!; ctx.drawImage(img, 0, 0, 100, 100);
          const pixels = ctx.getImageData(0, 0, 100, 100).data; let colored = 0;
          for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] > 200 && pixels[i] < 240 && pixels[i + 1] > 100) colored++;
          return colored;
        } finally { URL.revokeObjectURL(url); }
      });
      expect(painted).toBeGreaterThan(5000);
      const measure = () => page.evaluate(() => {
        const rect = (selector: string) => { const r = document.querySelector(selector)!.getBoundingClientRect(); return { top: r.top, left: r.left, width: r.width, height: r.height, bottom: r.bottom }; };
        return { board: rect('.cc-map'), map: rect('.cc-map-viewport'), actions: rect('[data-game-board-actions]'), primary: rect('[data-carcassonne-action-footer]'), camera: document.querySelector('.cc-map-viewport > svg > g')!.getAttribute('transform'), pageHeight: document.documentElement.scrollHeight, pageWidth: document.documentElement.scrollWidth };
      });
      const original = await measure(), samples: unknown[] = [];
      let camera = original.camera;
      const stable = async (name: string) => {
        const current = await measure(); samples.push({ name, ...current });
        for (const region of ['board', 'map', 'actions', 'primary'] as const) for (const property of ['top', 'left', 'width', 'height'] as const) expect(Math.abs(current[region][property] - original[region][property]), `${name}: ${region}.${property}`).toBeLessThanOrEqual(1);
        expect(current.camera, `${name}: camera`).toBe(camera);
        expect(current.pageHeight).toBeLessThanOrEqual(height + 1); expect(current.pageWidth).toBeLessThanOrEqual(width + 1);
        expect(current.primary.bottom).toBeLessThanOrEqual(height + 1); expect(current.primary.height).toBeGreaterThanOrEqual(44);
      };
      expect(original.board.left).toBe(14); expect(original.board.width).toBe(width - 28);
      // Real continuous RAF samples, not independent screenshots of each state.
      const idle = await page.evaluate(() => new Promise<string[]>(resolve => {
        const samples: string[] = []; const sample = () => { const e = document.querySelector('.cc-map-viewport')!, r = e.getBoundingClientRect(); samples.push(JSON.stringify([r.x, r.y, r.width, r.height, e.querySelector('svg > g')?.getAttribute('transform')])); if (samples.length < 120) requestAnimationFrame(sample); else resolve(samples); }; requestAnimationFrame(sample);
      }));
      expect(new Set(idle).size).toBe(1);
      const beforeZoom = camera;
      await page.getByRole('button', { name: '放大地图', exact: true }).tap();
      await expect.poll(async () => (await measure()).camera).not.toBe(beforeZoom);
      camera = (await measure()).camera; await stable('user zoom');
      const box = await svg.boundingBox();
      const beforePan = camera;
      await svg.dispatchEvent('pointerdown', { pointerId: 1, clientX: box!.x + 24, clientY: box!.y + 24 });
      await svg.dispatchEvent('pointermove', { pointerId: 1, clientX: box!.x + 54, clientY: box!.y + 44 });
      await svg.dispatchEvent('pointerup', { pointerId: 1, clientX: box!.x + 54, clientY: box!.y + 44 });
      // The map coalesces pointer moves into RAF; capture the baseline after that paint.
      await svg.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      await expect.poll(async () => (await measure()).camera).not.toBe(beforePan);
      camera = (await measure()).camera; await stable('user pan');
      const candidate = page.getByRole('button', { name: '地图候选 A', exact: true });
      for (let i = 0; i < 4 && !await candidate.count(); i++) { await page.getByRole('button', { name: '顺时针旋转地块', exact: true }).tap(); await stable('rotate'); }
      // Keyboard activation selects the world point without scrolling it into view.
      await candidate.focus(); await candidate.press('Enter'); await stable('selected preview');
      const confirm = page.getByRole('button', { name: '确认地块', exact: true });
      await expect(confirm).toBeEnabled(); await confirm.tap(); await expect(confirm).toBeDisabled(); await stable('pending, legal options removed');
      let seq = 3;
      const publish = (frame: Frame) => page.evaluate(frame => (window as unknown as { publishCarcassonneFrame: (value: Frame) => void }).publishCarcassonneFrame(frame), frame);
      await publish(frameFor('place_meeple', seq++)); await expect(page.locator('.cc-action-panel')).toHaveAttribute('data-carcassonne-phase', 'place_meeple'); await stable('opponent meeple step');
      const ownMeeple = frameFor('place_meeple', seq++); ownMeeple.view.carcassonne.roomData.currentPlayer = self;
      await publish(ownMeeple); await expect(page.getByRole('button', { name: '确认随从', exact: true })).toBeVisible(); await stable('own meeple step');
      await page.getByRole('button', { name: /^选择农夫/ }).first().tap(); await stable('farmer highlight');
      await publish(frameFor('turn_result', seq++)); await expect(page.locator('.cc-action-panel')).toHaveAttribute('data-carcassonne-phase', 'turn_result'); await stable('scoring step');
      const next = frameFor('place_tile', seq++); next.view.carcassonne.roomData.turnNumber += 1;
      await publish(next); await expect(page.locator('.cc-action-panel')).toHaveAttribute('data-carcassonne-phase', 'place_tile'); await stable('next turn');
      await page.getByRole('button', { name: '对局玩法速查', exact: true }).tap(); await page.getByRole('button', { name: '回到当前对局', exact: true }).tap(); await stable('rules return');
      await page.getByRole('button', { name: '适应地图', exact: true }).tap(); camera = (await measure()).camera; await stable('explicit fit');
      // A real viewport change is a separate, permitted relayout. Keep world scale/center.
      const world = camera!.replace(/^translate\([^)]*\) /, '');
      await page.setViewportSize({ width: height, height: width });
      await expect.poll(async () => (await measure()).camera?.replace(/^translate\([^)]*\) /, '')).toBe(world);
      await expect.poll(() => svg.evaluate(e => Math.max(Math.abs((e as SVGSVGElement).viewBox.baseVal.width - e.getBoundingClientRect().width), Math.abs((e as SVGSVGElement).viewBox.baseVal.height - e.getBoundingClientRect().height)))).toBeLessThanOrEqual(1);
      await page.setViewportSize({ width, height }); camera = (await measure()).camera;
      await expect.poll(async () => (await measure()).board.height).toBe(original.board.height);
      await expect.poll(() => svg.evaluate(e => Math.max(Math.abs((e as SVGSVGElement).viewBox.baseVal.width - e.getBoundingClientRect().width), Math.abs((e as SVGSVGElement).viewBox.baseVal.height - e.getBoundingClientRect().height)))).toBeLessThanOrEqual(1);
      camera = (await measure()).camera; await stable('viewport restored');
      await page.screenshot({ path: info.outputPath('village.png') });
      await info.attach('stable-board.json', { body: JSON.stringify({ painted, original, samples, idleUnique: new Set(idle).size }, null, 2), contentType: 'application/json' });
      expect(errors).toEqual([]);
    });
  }
  });
}
