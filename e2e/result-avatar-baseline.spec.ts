import { expect, test } from '@playwright/test';
import { collectUiBaselineIssues, uiBaseline } from './helpers/ui-baseline';
import { avatarGeometry, renderResult } from './helpers/result-avatar';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const baseline = JSON.parse(readFileSync(new URL('../docs/game-ui-baseline.json', import.meta.url), 'utf8')) as { games: string[]; legacyGames: string[] };
const games = [...baseline.games, ...baseline.legacyGames];
test.describe.configure({ mode: 'parallel' });
test.use({ reducedMotion: 'reduce' });

for (const game of games) for (const [width, height] of uiBaseline.viewports) {
  test(`Result avatar baseline ${game} ${width}: photo, AI and long names keep their geometry`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await renderResult(page, game, true);
    const avatars = await avatarGeometry(page);
    const usesBoard = width >= 768 && ['quoridor', 'onitama', 'hive'].includes(game);
    const namesOnly = game === 'onitama' || game === 'forsale' && width < 768;
    if (!usesBoard && !namesOnly && !['warchest', 'loveletter', 'fugitive'].includes(game)) expect(avatars.length).toBeGreaterThan(0);
    if (avatars.length) expect(avatars.some(avatar => avatar.image)).toBe(true);
    for (const avatar of avatars) {
      expect(Math.abs(avatar.width - avatar.height), game + ' avatar proportions').toBeLessThanOrEqual(uiBaseline.metrics.avatarProportionTolerance);
      expect(avatar.flexGrow).toBe('0'); expect(avatar.flexShrink).toBe('0');
      expect(avatar.leftInset).toBeGreaterThanOrEqual(-1); expect(avatar.rightInset).toBeGreaterThanOrEqual(-1);
      if (avatar.image) { expect(Math.abs(avatar.image.width - avatar.image.height)).toBeLessThanOrEqual(uiBaseline.metrics.avatarProportionTolerance); expect(avatar.image.objectFit).toBe('cover'); expect(avatar.image.complete).toBe(true); }
    }
    expect(errors).toEqual([]);
    await page.screenshot({ path: test.info().outputPath(`${game}-${width}.png`) });
  });
}

test('Result avatar baseline detects a growing avatar in the actual solo standings row', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await renderResult(page, 'yahtzee', false, true);
  await page.locator('[data-game-final-result-standings] [data-game-avatar]').evaluate(node => {
    node.style.setProperty('flex-grow', '1', 'important');
    node.style.setProperty('flex-basis', '0px', 'important');
  });
  expect(await collectUiBaselineIssues(page)).toContain('avatar-proportion');
});

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`Result avatar baseline Yahtzee solo ${width}: one player does not fill the rank row`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await renderResult(page, 'yahtzee', false, true);
    const avatars = await avatarGeometry(page);
    expect(avatars).toHaveLength(1);
    expect(Math.abs(avatars[0].width - avatars[0].height)).toBeLessThanOrEqual(uiBaseline.metrics.avatarProportionTolerance);
    expect(avatars[0].width).toBeLessThanOrEqual(40);
    await page.screenshot({ path: test.info().outputPath(`yahtzee-solo-${width}.png`) });
  });
}

for (const game of ['acquire', 'catan', 'tickettoride', 'yahtzee']) for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`Production CSS result avatar ${game} ${width}: built styles preserve the avatar window`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await renderResult(page, game, false, game === 'yahtzee');
    const assets = resolve('dist/assets');
    const sheets = readdirSync(assets).filter(name => name.endsWith('.css'));
    expect(sheets.length, 'pnpm build must run before the production CSS gate').toBeGreaterThan(0);
    await page.route('**/assets/*', async route => {
      const pathname = new URL(route.request().url()).pathname;
      if (!pathname.startsWith('/assets/')) return route.continue();
      const name = pathname.split('/').at(-1)!;
      const type = name.endsWith('.woff2') ? 'font/woff2' : name.endsWith('.webp') ? 'image/webp' : undefined;
      await route.fulfill({ body: readFileSync(resolve(assets, name)), contentType: type });
    });
    await page.locator('style,link[rel="stylesheet"]').evaluateAll(nodes => nodes.forEach(node => node.remove()));
    for (const sheet of sheets) await page.addStyleTag({ path: resolve(assets, sheet) });
    await page.evaluate(() => document.fonts.ready);
    const avatars = await avatarGeometry(page);
    expect(avatars.length).toBeGreaterThan(0);
    for (const avatar of avatars) {
      expect(Math.abs(avatar.width - avatar.height)).toBeLessThanOrEqual(uiBaseline.metrics.avatarProportionTolerance);
      expect(avatar.flexGrow).toBe('0');
      expect(avatar.width).toBeLessThanOrEqual(game === 'acquire' ? 56 : 40);
      if (avatar.image) expect(avatar.image.objectFit).toBe('cover');
    }
    await page.screenshot({ path: test.info().outputPath(`built-${game}-${width}.png`) });
  });
}
