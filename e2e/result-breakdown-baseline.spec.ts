import { expect, test } from '@playwright/test';
import { renderResult, resultFixture } from './helpers/result-avatar';
import { uiBaseline } from './helpers/ui-baseline';

test.describe.configure({ mode: 'parallel' });
test.use({ reducedMotion: 'reduce' });

for (const game of ['yahtzee', 'catan', 'tickettoride', 'sevenwonders', 'carcassonne']) for (const [width, height] of uiBaseline.viewports) {
  test(`Result breakdown ${game} ${width}: aligned values, total and responsive columns`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await renderResult(page, game, false, game === 'yahtzee');
    const breakdown = page.locator('[data-game-result-breakdown]');
    await expect(breakdown).toBeVisible();
    const geometry = await breakdown.evaluate(element => {
      const rows = [...element.querySelectorAll<HTMLElement>('[data-game-result-score-row]')].map(row => {
        const box = row.getBoundingClientRect(), label = row.querySelector('dt > span')!.getBoundingClientRect(), value = row.querySelector('[data-game-result-score-value]')!.getBoundingClientRect();
        return { left: box.left, right: box.right, labelLeft: label.left, labelRight: label.right, valueLeft: value.left, valueRight: value.right, centerDifference: Math.abs(label.y + label.height / 2 - value.y - value.height / 2) };
      });
      const total = element.querySelector<HTMLElement>('[data-game-result-score-total]')!, totalValue = total.querySelector<HTMLElement>('[data-game-result-score-value]')!;
      return { rows, totalRight: totalValue.getBoundingClientRect().right, totalFont: parseFloat(getComputedStyle(totalValue.parentElement!).fontSize), rowFont: parseFloat(getComputedStyle(element.querySelector('[data-game-result-score-row] strong')!).fontSize), separator: getComputedStyle(total).borderTopWidth, overflow: element.scrollWidth - element.clientWidth };
    });
    expect(geometry.rows.length).toBeGreaterThanOrEqual(4);
    const columns = new Map<number, typeof geometry.rows>();
    for (const row of geometry.rows) {
      const key = Math.round(row.left); columns.set(key, [...(columns.get(key) ?? []), row]);
      expect(row.valueLeft - row.labelRight).toBeGreaterThanOrEqual(12);
      expect(row.centerDifference).toBeLessThanOrEqual(3);
      expect(row.valueRight).toBeLessThanOrEqual(row.right + 1);
    }
    for (const rows of columns.values()) expect(Math.max(...rows.map(row => row.valueRight)) - Math.min(...rows.map(row => row.valueRight))).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.totalRight - Math.max(...geometry.rows.map(row => row.valueRight)))).toBeLessThanOrEqual(1);
    expect(geometry.totalFont).toBeGreaterThan(geometry.rowFont);
    expect(parseFloat(geometry.separator)).toBeGreaterThanOrEqual(1);
    expect(geometry.overflow).toBeLessThanOrEqual(1);
    const fixture = resultFixture(game, false, game === 'yahtzee').data;
    const expectedTotal = game === 'carcassonne' ? fixture.result.scores[fixture.playerId] : game === 'sevenwonders' ? fixture.playerData[fixture.playerId].breakdown.total : fixture.result.breakdown[fixture.playerId].total;
    await expect(breakdown.locator('[data-game-result-score-total] [data-game-result-score-value]')).toHaveText(String(expectedTotal));
    const layout = await page.locator('[data-game-final-result-content]').evaluate(element => ({ display: getComputedStyle(element).display, columns: getComputedStyle(element).gridTemplateColumns.split(' ').length, width: element.getBoundingClientRect().width }));
    expect(layout.width).toBeLessThanOrEqual(1370);
    if (width >= 768) expect(layout.columns).toBe(width > 1180 ? 2 : 1);
    else expect(layout.display).toBe('flex');
    for (const avatar of await page.locator('[data-game-final-result-standings] [data-game-avatar]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width - node.getBoundingClientRect().height))) expect(Math.abs(avatar)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
    await page.screenshot({ path: test.info().outputPath(`breakdown-${game}-${width}.png`) });
  });
}

test('Result breakdown keeps zero scores and detects value misalignment', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await renderResult(page, 'sevenwonders');
  const row = page.locator('[data-game-result-score-row]').filter({ hasText: '军事' });
  await expect(row.locator('[data-game-result-score-value]')).toHaveText('0');
  await row.locator('dd').evaluate(element => { element.style.paddingRight = '20px'; });
  const rights = await page.locator('[data-game-result-score-row] [data-game-result-score-value]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().right));
  expect(Math.max(...rights) - Math.min(...rights)).toBeGreaterThan(10);
});

for (const game of ['acquire', 'yahtzee', 'catan', 'tickettoride']) for (const [width, height] of [[767, 760], [768, 760], [1180, 900], [1181, 900], [2560, 1440]]) {
  test(`Result layout boundaries ${game} ${width}: Acquire columns and large-screen limits`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await renderResult(page, game);
    const layout = await page.locator('[data-game-final-result-content]').evaluate(element => ({ width: element.getBoundingClientRect().width, display: getComputedStyle(element).display, columns: getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length }));
    expect(layout.width).toBeLessThanOrEqual(1370);
    if (width >= 768) expect(layout.columns).toBe(width > 1180 ? 2 : 1);
    else expect(layout.display).toBe('flex');
    if (game !== 'acquire') {
      const size = await page.locator('[data-game-result-score-total] > strong').evaluate(element => parseFloat(getComputedStyle(element).fontSize));
      expect(size).toBe(width < 768 ? 22 : 26);
      if (width >= 768) {
        const padding = await page.locator('[data-game-final-result]').evaluate(element => parseFloat(getComputedStyle(element).paddingLeft));
        expect(padding).toBe(width < 1200 ? 22 : 32);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: test.info().outputPath(`boundary-${game}-${width}.png`) });
  });
}
