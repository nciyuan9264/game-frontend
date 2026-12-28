import { devices, expect, test as base } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';

// Parallel Vite startup resolves a large module/font graph; production retains its 15-second scene readiness budget.
const initialSceneTimeout = process.env.PLAYWRIGHT_PRODUCTION === '1' ? 15_000 : 30_000;
const view = JSON.parse(readFileSync(new URL('../src/features/dev-preview/carcassonne-fixtures.json', import.meta.url), 'utf8')).play;
const frame = { schemaVersion: 2, type: 'ROOM_SYNC', roomID: view.roomID, matchID: view.matchID, seq: view.seq, view: { carcassonne: view } };
for (const browserName of ['chromium', 'webkit'] as const) {
  const test = base.extend({ page: async ({ playwright, baseURL }, use) => {
    const browser = await playwright[browserName].launch(browserName === 'webkit' && process.env.WEBKIT_EXECUTABLE_PATH ? { executablePath: process.env.WEBKIT_EXECUTABLE_PATH } : {});
    const context = await browser.newContext({ baseURL, serviceWorkers: 'block', hasTouch: true, isMobile: true, reducedMotion: 'reduce', deviceScaleFactor: 1, userAgent: browserName === 'webkit' ? devices['iPhone 13'].userAgent : devices['Pixel 5'].userAgent });
    try { await use(await context.newPage()); } finally { await browser.close(); }
  } });
  test.describe(`${browserName} Carcassonne viewing zoom`, () => {
    for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
      test(`26-tile overview and precise local preview at ${width}×${height}`, async ({ page }, info) => {
        await page.setViewportSize({ width, height });
        const transport = await installCompositionGame(page, 'carcassonne', { playSnapshot: frame as unknown as CompositionSnapshot }); transport.startPlay();
        const commands: string[] = [];
        await page.routeWebSocket('**', socket => { socket.send(JSON.stringify(frame)); socket.onMessage(data => { const command = JSON.parse(String(data)); if (command.type?.startsWith('game_')) commands.push(command.type); }); });
        await page.goto(`/game/carcassonne/match?roomID=${frame.roomID}`); await expect(page.locator('[data-board-tile]')).toHaveCount(26, { timeout: initialSceneTimeout }); await page.evaluate(() => document.fonts.ready);
        const measure = () => page.evaluate(() => {
          const rect = (selector: string) => { const r = document.querySelector(selector)!.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
          return { board: rect('.cc-map'), actions: rect('[data-game-board-actions]'), footer: rect('[data-carcassonne-action-footer]') };
        });
        const original = await measure(), svg = page.locator('.cc-map-viewport > svg');
        const scale = () => svg.locator(':scope > g').getAttribute('transform').then(value => Number(value?.match(/scale\(([^)]+)\)/)?.[1]));
        const initial = await scale(); if (width < 768) expect(initial).toBeGreaterThanOrEqual(48 / 72);
        const minus = page.getByRole('button', { name: '缩小地图', exact: true });
        for (let i = 0; i < 30 && await minus.isEnabled(); i++) await minus.click();
        await expect(minus).toBeDisabled(); const overviewScale = await scale();
        expect(overviewScale).toBeLessThanOrEqual(.100001); expect(overviewScale).toBeGreaterThanOrEqual(.005);
        if (width < 768) expect(initial / overviewScale).toBeGreaterThanOrEqual(6.6);
        const fullMap = await svg.locator(':scope > g').evaluate((g, tiles) => {
          const matrix = (g as SVGGraphicsElement).getScreenCTM()!, r = g.closest('svg')!.getBoundingClientRect();
          return tiles.every(tile => [new DOMPoint(tile.x * 72, tile.y * 72), new DOMPoint(tile.x * 72 + 72, tile.y * 72 + 72)].every(p => { const point = p.matrixTransform(matrix); return point.x >= r.left - 1 && point.x <= r.right + 1 && point.y >= r.top - 1 && point.y <= r.bottom + 1; }));
        }, view.roomData.board as { x: number; y: number }[]);
        expect(fullMap).toBe(true);
        await page.screenshot({ path: info.outputPath('overview.png') });
        const candidate = page.getByRole('button', { name: '地图候选 A', exact: true });
        for (let i = 0; i < 4 && !await candidate.count(); i++) await page.getByRole('button', { name: '顺时针旋转地块', exact: true }).click();
        await candidate.tap(); await expect(candidate).toHaveAttribute('aria-pressed', 'true');
        await expect(page.getByRole('button', { name: '确认地块', exact: true })).toBeEnabled();
        expect(await scale()).toBeCloseTo(overviewScale, 7); expect(commands).toEqual([]);
        await expect(page.locator('[data-board-tile]')).toHaveCount(26);
        await page.getByRole('button', { name: '放大地图', exact: true }).click(); expect(await scale()).toBeGreaterThan(overviewScale);
        await page.getByRole('button', { name: '适应地图', exact: true }).click(); if (width < 768) expect(await scale()).toBeGreaterThanOrEqual(48 / 72);
        const current = await measure();
        for (const region of ['board', 'actions', 'footer'] as const) current[region].forEach((value, index) => expect(Math.abs(value - original[region][index])).toBeLessThanOrEqual(1));
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
        expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
      });
    }
  });
}
