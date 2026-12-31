import { test, expect, type Page } from '@playwright/test';
import { connectCascadia } from './helpers/cascadia';

const engine = process.env.CASCADIA_PREVIEW_WS;
test.skip(!engine, 'Requires the local Cascadia authority harness');
const rects = (page: Page) => page.evaluate(() => Object.fromEntries(['board', 'actions', 'primary'].map(name => {
  const selector = name === 'board' ? '[data-game-board-area]' : name === 'actions' ? '[data-game-board-actions]' : '[data-game-primary-action]';
  const r = document.querySelector(selector)!.getBoundingClientRect(); return [name, { top: r.top, left: r.left, width: r.width, height: r.height }];
})));

for (const [width, height] of [[320, 568], [360, 800], [390, 844], [700, 641], [767, 761], [768, 760], [1024, 768], [1440, 900], [1920, 1080], [2560, 1440]]) {
  test(`Cascadia built application: stable real turn ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height }); await connectCascadia(page, [], engine!);
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto('/game/cascadia/match?roomID=PREVIEW-CASCADIA');
    await page.getByRole('button', { name: '开始旅程', exact: true }).click();
    await page.getByRole('button', { name: /确认开局/ }).click();
    await expect(page.getByRole('button', { name: '选择组合 1', exact: true })).toBeEnabled();
    await page.evaluate(() => document.fonts.ready);
    const original = await rects(page), samples = [original];
    await page.getByRole('button', { name: '放大地图', exact: true }).click();
    await page.getByRole('button', { name: '选择组合 1', exact: true }).click(); samples.push(await rects(page));
    await page.getByRole('button', { name: '顺时针旋转60度', exact: true }).click(); samples.push(await rects(page));
    await page.getByRole('button', { name: '重选', exact: true }).click(); samples.push(await rects(page));
    await page.getByRole('button', { name: '选择组合 1', exact: true }).click();
    await page.getByLabel('栖地落点候选').locator('button').first().click(); samples.push(await rects(page));
    await page.getByRole('button', { name: '放归动物', exact: true }).click();
    await page.getByRole('button', { name: '确认本手', exact: true }).click(); samples.push(await rects(page));
    await expect(page.getByRole('button', { name: '选择组合 1', exact: true })).toBeEnabled(); samples.push(await rects(page));
    const opponent = page.getByLabel('旅行者盘面').locator('button').nth(1), opponentName = await opponent.locator('strong').innerText();
    await opponent.click(); samples.push(await rects(page));
    await expect(page.locator('.board-svg')).toHaveAttribute('aria-label', `${opponentName}的山野 · 六边形栖息地地图`);
    await page.getByRole('button', { name: '玩法', exact: true }).click(); samples.push(await rects(page));
    await page.getByRole('button', { name: '关闭面板', exact: true }).click();
    await page.locator('[data-game-action-body]').evaluate(node => { node.scrollTop = node.scrollHeight; }); samples.push(await rects(page));
    for (const sample of samples) for (const name of ['board', 'actions', 'primary']) for (const field of ['top', 'left', 'width', 'height']) expect(Math.abs(sample[name][field] - original[name][field])).toBeLessThanOrEqual(1);
    expect(original.primary.height).toBeGreaterThanOrEqual(44); expect(original.primary.top + original.primary.height).toBeLessThanOrEqual(height);
    const documentSize = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.body.scrollHeight }));
    expect(documentSize.width).toBeLessThanOrEqual(width + 1); expect(documentSize.height).toBeLessThanOrEqual(height + 1); expect(errors).toEqual([]);
    await testInfo.attach('built-stability.json', { body: JSON.stringify({ samples, documentSize }), contentType: 'application/json' });
    await page.screenshot({ path: testInfo.outputPath(`built-${width}.png`) });
  });
}

test('Cascadia short screen: safe area, enlarged text and reduced motion', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 568 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await connectCascadia(page, [], engine!);
  await page.goto('/game/cascadia/match?roomID=PREVIEW-CASCADIA');
  await page.getByRole('button', { name: '开始旅程', exact: true }).click(); await page.getByRole('button', { name: /确认开局/ }).click();
  await expect(page.getByRole('button', { name: '选择组合 1', exact: true })).toBeEnabled();
  await page.addStyleTag({ content: '.cascadia-root [data-game-play-content]{padding-bottom:calc(var(--game-match-section-gap) + 32px)!important}' });
  await page.evaluate(() => {
    for (const node of document.querySelectorAll<HTMLElement>('.cascadia-root strong,.cascadia-root small,.cascadia-root p,.cascadia-root button>span,.cascadia-root [data-game-primary-action] button')) node.style.fontSize = `${parseFloat(getComputedStyle(node).fontSize) * 2}px`;
  });
  await page.getByRole('button', { name: '选择组合 1', exact: true }).click();
  await page.getByLabel('栖地落点候选').locator('button').first().click(); await page.getByRole('button', { name: '放归动物', exact: true }).click();
  await expect(page.getByRole('button', { name: '确认本手', exact: true })).toBeEnabled();
  const frame = await rects(page); expect(frame.primary.top + frame.primary.height).toBeLessThanOrEqual(536); expect(frame.primary.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.body.scrollHeight)).toBeLessThanOrEqual(569);
  expect(await page.locator('.forest-light').evaluate(node => getComputedStyle(node).animationName)).toBe('none');
  await page.screenshot({ path: testInfo.outputPath('short-safe-text.png') });
});
