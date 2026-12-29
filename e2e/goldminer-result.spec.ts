import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { statePreviewPath } from '../src/features/dev-preview/config';
const fixtures = JSON.parse(readFileSync(new URL('../src/features/dev-preview/goldminer-fixtures.json', import.meta.url), 'utf8'));

for (const [width, height] of [[320, 568], [390, 844], [1024, 768], [1440, 900], [2560, 1440]]) {
    test(`goldminer result ranks, readable rounds and fixed actions ${width}x${height}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        const sample = structuredClone(fixtures.find((frame: { key: string }) => frame.key === 'end').view);
        await page.route('**/pam-api/**', route => {
            const url = new URL(route.request().url());
            const data = url.pathname.endsWith('/auth/profile') ? { user_id: 'preview-player', display_name: '矿友', roles: ['player'] }
                : { roomID: 'PREVIEW-GOLDMINER', gameType: 'goldminer', currentMatchID: sample.matchID, maxPlayers: 8, ownerPlayerID: 'preview-player', visibility: 'private', players: [], metrics: { goldminer: { progressCurrent: 8, progressTotal: 8 } } };
            return route.fulfill({ json: { status_code: 200, message: 'ok', data } });
        });
        await page.routeWebSocket('**/ws**', ws => ws.send(JSON.stringify(sample)));
        await page.goto('/game/goldminer/match?roomID=PREVIEW-GOLDMINER');
        await expect(page.getByTestId('goldminer-result')).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expect(page.getByRole('heading', { name: '合作达标！' })).toBeVisible();
        const ranks = await page.locator('[data-game-final-result-player]').evaluateAll(rows => rows.map(row => row.firstElementChild!.textContent));
        expect(ranks).toEqual(['#1', '#2', '#3', '#4', '#5', '#6', '#7', '#8']);
        const measure = () => page.evaluate(() => {
            const r = (selector: string) => { const rect = document.querySelector(selector)!.getBoundingClientRect(); return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }; };
            return { hero: r('[data-game-final-result-hero]'), actions: r('[data-game-final-result-actions]'), content: r('[data-game-final-result-content]'), page: r('[data-game-final-result]'), bodyWidth: document.documentElement.scrollWidth, bodyHeight: document.documentElement.scrollHeight };
        });
        const before = await measure();
        expect(before.bodyWidth).toBeLessThanOrEqual(width + 1);expect(before.bodyHeight).toBeLessThanOrEqual(height + 1);
        expect(before.hero.height).toBeLessThan(180);
        if (width >= 1440) expect(before.page.width).toBeLessThanOrEqual(1434);
        await page.screenshot({ path: `/tmp/goldminer-result-${width}-top.png` });
        for (const name of ['回看矿场', '回到大厅', '再来一局']) await expect(page.getByRole('button', { name, exact: true })).toBeInViewport();
        await page.locator('[data-game-scroll-region="final-result-body"]').evaluate(node => { node.scrollTop = node.scrollHeight; });
        await expect(page.getByRole('table')).toBeInViewport();
        expect(await page.getByRole('table').getByRole('row').count()).toBe(sample.view.goldminer.roomData.roundResults.length + 1);
        const after = await measure();
        for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(before.actions[key] - after.actions[key])).toBeLessThanOrEqual(1);
        await page.screenshot({ path: `/tmp/goldminer-result-${width}.png` });
        await page.getByRole('button', { name: '回看矿场', exact: true }).click();
        await expect(page.locator('canvas')).toBeVisible();
        await page.getByRole('button', { name: '返回成绩', exact: true }).click();
        await expect(page.getByTestId('goldminer-result')).toBeVisible();
    });
}

for (const game of ['acquire', 'quoridor', 'sevenwonders'] as const) {
    test(`shared result boundary remains valid for ${game}`, async ({ page }) => {
        test.skip(process.env.PLAYWRIGHT_PRODUCTION === '1', 'Cross-game fixtures use the development preview; current Gold Miner production checks run above.');
        await page.setViewportSize({ width: 2560, height: 1440 });
        await page.goto(statePreviewPath(game, 'end'));
        await expect(page.locator('[data-game-final-result]')).toBeVisible();
        const measured = await page.locator('[data-game-final-result]').evaluate(node => {
            const rect = node.getBoundingClientRect();
            return { width: rect.width, x: rect.x, standard: node.getAttribute('data-game-final-result-presentation') === 'standard', columns: node.getAttribute('data-game-final-result-layout') === 'columns', bodyWidth: document.documentElement.scrollWidth, bodyHeight: document.documentElement.scrollHeight };
        });
        expect(measured.bodyWidth).toBeLessThanOrEqual(2561);expect(measured.bodyHeight).toBeLessThanOrEqual(1441);
        if (measured.standard && measured.columns) { expect(measured.width).toBeLessThanOrEqual(1434);expect(Math.abs(measured.x + measured.width / 2 - 1280)).toBeLessThanOrEqual(1); }
    });
}
