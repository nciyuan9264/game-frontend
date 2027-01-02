import { test, expect, type Page } from '@playwright/test';
import type { CascadiaRoomView } from '../src/api/generated/game-platform';
import { connectCascadia } from './helpers/cascadia';
import { clickMapCell, positionMapCell } from './helpers/cascadia-map';

test.use({ hasTouch: true });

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
    const bodySize = () => page.locator('[data-game-action-body]').evaluate(node => ({ height: node.clientHeight, scrollHeight: node.scrollHeight }));
    if (width < 768) { const body = await bodySize(); expect(body.scrollHeight).toBeLessThanOrEqual(body.height + 1); }
    await page.getByRole('button', { name: '放大地图', exact: true }).click();
    await page.getByRole('button', { name: '选择组合 1', exact: true }).click(); samples.push(await rects(page));
    if (width < 768) { const body = await bodySize(); expect(body.scrollHeight).toBeLessThanOrEqual(body.height + 1); }
    await page.getByRole('button', { name: '重选', exact: true }).click(); samples.push(await rects(page));
    await page.getByRole('button', { name: '选择组合 1', exact: true }).click();
    await clickMapCell(page, page.locator('.board-svg [data-hex=empty][role=button]').first()); samples.push(await rects(page));
    await page.getByRole('button', { name: '顺时针旋转60度', exact: true }).click(); samples.push(await rects(page));
    await page.getByRole('button', { name: '放归动物', exact: true }).click();
    await page.getByRole('button', { name: /^(确认回合|完成旅程)$/, exact: true }).click(); samples.push(await rects(page));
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
  await clickMapCell(page, page.locator('.board-svg [data-hex=empty][role=button]').first()); await page.getByRole('button', { name: '放归动物', exact: true }).click();
  await expect(page.getByRole('button', { name: /^(确认回合|完成旅程)$/, exact: true })).toBeEnabled();
  const frame = await rects(page); expect(frame.primary.top + frame.primary.height).toBeLessThanOrEqual(536); expect(frame.primary.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.body.scrollHeight)).toBeLessThanOrEqual(569);
  expect(await page.locator('.forest-light').evaluate(node => getComputedStyle(node).animationName)).toBe('none');
  await page.screenshot({ path: testInfo.outputPath('short-safe-text.png') });
});

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`Cascadia direct map input ${width}: press, drag, pinch, touch and keyboard`, async ({ page }, info) => {
    await page.setViewportSize({ width, height }); const views: CascadiaRoomView[] = [];
    await connectCascadia(page, views, engine!); await page.goto('/game/cascadia/match?roomID=PREVIEW-CASCADIA');
    await page.getByRole('button', { name: '开始旅程', exact: true }).click(); await page.getByRole('button', { name: /确认开局/ }).click();
    await expect(page.getByRole('button', { name: '选择组合 1', exact: true })).toBeEnabled();
    const original = await rects(page), initial = views.at(-1)!;
    const pair = Math.max(0, initial.roomData.marketAnimals.findIndex(animal => initial.playerData[initial.playerId].board.some(cell => !cell.animal && cell.wildlife.includes(animal))));
    await page.getByRole('button', { name: '选择组合 ' + (pair + 1), exact: true }).click();
    await expect(page.locator('.cascadia-candidates,.cascadia-pages')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '顺时针旋转60度', exact: true })).toBeDisabled();
    const target = page.locator('.board-svg [data-hex=empty][role=button]').first(); await positionMapCell(page, target);
    const point = await target.evaluate(node => { const cell = node as SVGGraphicsElement; const p = new DOMPoint(0, 0).matrixTransform(cell.getScreenCTM()!); return { x: p.x, y: p.y, transform: getComputedStyle(cell).transform }; });
    await page.mouse.move(point.x, point.y); await page.mouse.down();
    expect(await target.evaluate(node => getComputedStyle(node).transform)).toBe(point.transform);
    await page.mouse.move(point.x + 24, point.y + 18, { steps: 6 }); await page.mouse.up();
    await expect(page.getByRole('tab', { name: '规划栖地', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.board-svg [data-selected=true]')).toHaveCount(0);
    const svg = page.locator('.board-svg'), bounds = (await svg.boundingBox())!, center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    const before = await svg.evaluate(node => (node.querySelector('g') as SVGGraphicsElement).getScreenCTM()!.a);
    const input = await page.context().newCDPSession(page);
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: center.x - 20, y: center.y, id: 1 }, { x: center.x + 20, y: center.y, id: 2 }] });
    for (let step = 1; step <= 6; step++) await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: center.x - 20 - step * 2, y: center.y, id: 1 }, { x: center.x + 20 + step * 2, y: center.y, id: 2 }] });
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await input.detach();
    await expect.poll(() => svg.evaluate(node => (node.querySelector('g') as SVGGraphicsElement).getScreenCTM()!.a)).toBeGreaterThan(before + 0.05);
    await expect(page.locator('.board-svg [data-selected=true]')).toHaveCount(0);
    { const point = await positionMapCell(page, target); await page.touchscreen.tap(point.x, point.y); }
    await expect(page.getByRole('tab', { name: '安置动物', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: '顺时针旋转60度', exact: true }).click();
    await page.getByRole('button', { name: '撤回本回合规划', exact: true }).click();
    await positionMapCell(page, target); await target.focus(); await target.press('Enter');
    await expect(page.getByRole('tab', { name: '安置动物', exact: true })).toHaveAttribute('aria-selected', 'true');
    const animals = page.locator('.board-svg [data-hex=tile][role=button]'); { const point = await positionMapCell(page, animals.first()); await page.touchscreen.tap(point.x, point.y); }
    await expect(page.getByRole('button', { name: '确认回合', exact: true })).toBeEnabled();
    const ready = await rects(page); for (const name of ['board', 'actions', 'primary']) for (const field of ['top', 'left', 'width', 'height']) expect(Math.abs(ready[name][field] - original[name][field])).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath('direct-map-' + width + '.png') });
    await page.getByRole('button', { name: '确认回合', exact: true }).click();
    await expect.poll(() => views.at(-1)?.playerData[views.at(-1)!.playerId].turns).toBe(1);
    await info.attach('direct-map-input.json', { body: JSON.stringify({ original, ready, current: views.at(-1) }), contentType: 'application/json' });
  });
}
