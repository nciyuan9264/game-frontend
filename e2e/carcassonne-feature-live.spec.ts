import { devices, expect, test as base } from '@playwright/test';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { CarcassonneRoomView } from '../src/api/generated/game-platform';
let directory: string, server: ChildProcess, engine: string;
base.beforeAll(async () => {
  directory=mkdtempSync(path.join(tmpdir(),'carca-feature-authority-'));
  const env={...process.env,GOCACHE:'/tmp/gamebus-carcassonne-geometry-go-cache'}; delete env.GOROOT;
  const binary=path.join(directory,'authority');
  execFileSync('go',['build','-o',binary,'./cmd/carcassonne-preview'],{cwd:process.env.GAMEBUS_BACKEND_DIR||'../game-platform',env,stdio:'pipe'});
  server=spawn(binary,[],{env:{...env,CARCASSONNE_PREVIEW_ADDR:'127.0.0.1:0'},stdio:['ignore','pipe','pipe']});
  engine=await new Promise<string>((resolve,reject)=>{let output='';server.stdout!.on('data',data=>{output+=String(data);const match=output.match(/CARCASSONNE_PREVIEW_WS=(\S+)/);if(match)resolve(match[1]);});server.on('error',reject);server.on('exit',code=>reject(new Error(`Authority exited ${code}`)));});
});
base.afterAll(()=>{server?.kill('SIGTERM');if(directory)rmSync(directory,{recursive:true,force:true});});
for (const browserName of ['chromium', 'webkit'] as const) {
  const test = base.extend({ page: async ({ playwright, baseURL }, use) => {
    const browser = await playwright[browserName].launch(browserName === 'webkit' && process.env.WEBKIT_EXECUTABLE_PATH ? { executablePath: process.env.WEBKIT_EXECUTABLE_PATH } : {});
    const context = await browser.newContext({ baseURL, deviceScaleFactor: 1, hasTouch: true, isMobile: true, userAgent: browserName === 'webkit' ? devices['iPhone 13'].userAgent : devices['Pixel 5'].userAgent });
    try { await use(await context.newPage()); } finally { await browser.close(); }
  } });
  test.describe(`${browserName} feature geometry`, () => {
    for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
      test(`real farmer preview and committed placement agree at ${width}×${height}`, async ({ page }, info) => {
        await page.setViewportSize({ width, height }); const views: CarcassonneRoomView[] = [], errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('websocket', socket => socket.on('framereceived', event => { const value = JSON.parse(String(event.payload)); if (value.view?.carcassonne) views.push(value.view.carcassonne); }));
        const params = new URLSearchParams({ __preview: '1', game: 'carcassonne', scene: 'play', controls: '0', roomID: 'PREVIEW-CARCASSONNE', engine });
        await page.goto(`/game/carcassonne/match?${params}`);
        const candidate = page.getByRole('button', { name: width < 768 ? '地图候选 A' : '选择候选 A', exact: true });
        await expect(page.locator('.cc-map')).toBeVisible();
        for (let i = 0; i < 4 && !await candidate.count(); i++) await page.getByRole('button', { name: '顺时针旋转地块', exact: true }).click();
        await page.getByRole('button', { name: '适应地图', exact: true }).click(); await candidate.click();
        await page.getByRole('button', { name: '确认地块', exact: true }).click();
        await expect(page.getByRole('button', { name: '跳过随从', exact: true })).toBeVisible();
        const view = views.at(-1)!, option = view.roomData.claimOptions.find(value => value.available && value.feature.kind === 'field')!;
        expect(option).toBeTruthy(); const tile = view.roomData.lastTile!;
        await page.getByRole('button', { name: `选择农夫 ${option.feature.id}`, exact: true }).click();
        const preview = page.locator('[data-meeple-preview="true"]'); await expect(preview).toHaveCount(1);
        const measure = () => page.evaluate(() => { const rect = (selector: string) => { const r = document.querySelector(selector)!.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }; return { board: rect('.cc-map'), actions: rect('[data-game-board-actions]'), primary: rect('[data-carcassonne-action-footer]'), camera: document.querySelector('.cc-map-viewport > svg > g')!.getAttribute('transform') }; });
        const original = await measure(), transform = await preview.getAttribute('transform'), svg = await preview.locator('svg').evaluate(e => ({ width: e.getAttribute('width'), height: e.getAttribute('height'), x: e.getAttribute('x'), y: e.getAttribute('y') }));
        await page.screenshot({ path: info.outputPath('farmer-preview.png') });
        await page.getByRole('button', { name: '确认随从', exact: true }).click();
        await expect.poll(() => views.at(-1)?.roomData.claims.some(claim => claim.owner === view.playerId && claim.feature === option.feature.id && claim.x === tile.x && claim.y === tile.y)).toBe(true);
        const committed = page.locator(`[data-board-meeple="${option.feature.id}"][data-meeple-owner="${view.playerId}"][data-meeple-tile="${tile.x},${tile.y}"]:not([data-meeple-preview])`);
        await expect(committed).toHaveCount(1); await expect(preview).toHaveCount(0);
        expect(await committed.getAttribute('transform')).toBe(transform);
        expect(await committed.locator('svg').evaluate(e => ({ width: e.getAttribute('width'), height: e.getAttribute('height'), x: e.getAttribute('x'), y: e.getAttribute('y') }))).toEqual(svg);
        const current = await measure();
        for (const region of ['board', 'actions', 'primary'] as const) for (const property of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(current[region][property] - original[region][property])).toBeLessThanOrEqual(1);
        expect(current.camera).toBe(original.camera); expect(errors).toEqual([]);
        await page.screenshot({ path: info.outputPath('farmer-committed.png') });
      });
    }
  });
}
