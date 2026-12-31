import { test, expect, type Page } from '@playwright/test';
import { previewPath } from '../src/features/dev-preview/config';

const productionURL = process.env.GOLDMINER_PRODUCTION_URL;
const geometry = (page: Page) => page.evaluate(() => {
    const panel = document.querySelector('[data-game-mobile-guide-panel]')!;
    return [document.querySelector('[data-game-public-page="guide"]')!, panel, panel.lastElementChild!]
        .map(node => {
            const r = node.getBoundingClientRect();
            return [r.x, r.y, r.width, r.height];
        });
});

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
    test(`goldminer guide advances through every chapter at ${width}×${height}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.route('**/pam-api/**', route => route.fulfill({ json: {
            status_code: 200, message: 'ok', data: { user_id: 'guide-player', display_name: '矿友', roles: ['player'] },
        } }));
        await page.goto(`${productionURL ?? ''}/game/goldminer/guide`);
        await expect(page.getByRole('heading', { name: '瞄准了，就下钩。', exact: true })).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        const before = await geometry(page);
        const check = async () => {
            const after = await geometry(page);
            for (let i = 0; i < before.length; i++) for (let j = 0; j < 4; j++)
                expect(Math.abs(before[i][j] - after[i][j])).toBeLessThanOrEqual(1);
            expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height + 1);
            const actions = page.getByRole('button', { name: /^(下一步|进入矿友营地)$/ });
            await expect(actions).toBeInViewport();
            expect((await actions.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        };
        await expect(page.getByRole('button', { name: '上一步', exact: true })).toBeDisabled();
        for (const title of ['现金累计，目标逐回合提高。', '五种经典道具，每回合各限购一个。', '和矿友进入同一张矿图。']) {
            await page.getByRole('button', { name: '下一步', exact: true }).click();
            await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
            await check();
        }
        await expect(page.getByRole('button', { name: '进入矿友营地', exact: true })).toBeVisible();
        await page.getByRole('button', { name: '上一步', exact: true }).click();
        await expect(page.getByRole('heading', { name: '五种经典道具，每回合各限购一个。', exact: true })).toBeVisible();
        await check();
        await page.getByRole('tab', { name: '下钩', exact: true }).click();
        await expect(page.getByRole('button', { name: '上一步', exact: true })).toBeDisabled();
        await check();
        await page.getByRole('tab', { name: '联机', exact: true }).click();
        await check();
        await page.locator('[data-game-mobile-scroll-owner="guide"]').evaluate(node => node.scrollTop = node.scrollHeight);
        await check();
        await page.screenshot({ path: `/tmp/goldminer-guide-${width}.png` });
        await page.getByRole('button', { name: '进入矿友营地', exact: true }).click();
        await expect(page).toHaveURL(/\/game\/goldminer$/);
    });
}

test.describe('shared guide actions', () => {
    test.skip(!!productionURL, 'Development previews are checked on the local dev server.');
    for (const game of ['acquire', 'azul', 'yahtzee'] as const) for (const [width, height] of [[320, 568], [1440, 900]]) {
        test(`${game} keeps guide actions reachable at ${width}×${height}`, async ({ page }) => {
            await page.setViewportSize({ width, height });
            await page.goto(previewPath(game, 'guide', false));
            const panel = page.locator('[data-game-mobile-guide-panel]');
            await expect(panel).toBeVisible();
            await page.evaluate(() => document.fonts.ready);
            const actions = panel.locator(':scope > div:last-child');
            const before = await actions.boundingBox();
            for (const button of await actions.locator('button,a').all()) {
                await expect(button).toBeInViewport();
                expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
            }
            await page.locator('[data-game-mobile-scroll-owner="guide"]').evaluate(node => node.scrollTop = node.scrollHeight);
            expect(await actions.boundingBox()).toEqual(before);
            expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height + 1);
        });
    }
});
