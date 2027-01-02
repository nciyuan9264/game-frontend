import { test, expect, type Page } from '@playwright/test';
import type { CascadiaRoomView } from '../src/api/generated/game-platform';
import { connectCascadia } from './helpers/cascadia';
import { clickMapCell, positionMapCell } from './helpers/cascadia-map';

declare global {
  interface Window {
    __cascadiaEffectsProbe: { watch: boolean; moves: boolean; reads: number; gradients: number; ambient: number; action: number };
    __setCascadiaVisibility: (hidden: boolean) => void;
  }
}

test.use({ hasTouch: true });

const engine = process.env.CASCADIA_PREVIEW_WS;
test.skip(!engine, 'Requires the local Cascadia authority harness');
const rects = (page: Page) => page.evaluate(() => Object.fromEntries(['board', 'actions', 'primary'].map(name => {
  const selector = name === 'board' ? '[data-game-board-area]' : name === 'actions' ? '[data-game-board-actions]' : '[data-game-primary-action]';
  const r = document.querySelector(selector)!.getBoundingClientRect(); return [name, { top: r.top, left: r.left, width: r.width, height: r.height }];
})));
const terrainCenterOffset = (node: Element) => {
  const graphic = node.closest('.hex-material') as SVGGraphicsElement, terrain = node as SVGGraphicsElement;
  const a = new DOMPoint(0, 0).matrixTransform(graphic.getScreenCTM()!), b = new DOMPoint(0, 0).matrixTransform(terrain.getScreenCTM()!);
  return Math.hypot(a.x - b.x, a.y - b.y);
};

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`Cascadia terrain rotation ${width}: centered six directions and authoritative commit`, async ({ page }, info) => {
    await page.setViewportSize({ width, height }); const views: CascadiaRoomView[] = [];
    await connectCascadia(page, views, engine!); await page.goto('/game/cascadia/match?roomID=PREVIEW-CASCADIA');
    await page.getByRole('button', { name: '开始旅程', exact: true }).click(); await page.getByRole('button', { name: /确认开局/ }).click();
    await expect(page.getByRole('button', { name: '选择组合 1', exact: true })).toBeEnabled();
    const initial = views.at(-1)!, index = initial.roomData.marketTiles.findIndex(tile => tile.habitats.length === 2);
    expect(index).toBeGreaterThanOrEqual(0); const tile = initial.roomData.marketTiles[index];
    await page.getByRole('button', { name: `选择组合 ${index + 1}`, exact: true }).click();
    await clickMapCell(page, page.locator('.board-svg [data-hex=empty][role=button]').first());
    const draft = page.locator('.board-svg [data-hex=tile][data-selected=true]');
    const point = await draft.getAttribute('data-cell'); const original = await rects(page);
    const faces = [draft.locator('.terrain-face'), page.locator('.cascadia-picked .terrain-face')];
    for (let step = 0; step <= 7; step++) {
      if (step) await page.getByRole('button', { name: '顺时针旋转60度', exact: true }).click();
      const rotation = step % 6;
      for (const face of faces) {
        const expected = Array.from({ length: 6 }, (_, side) => tile.habitats[(side - rotation + 6) % 6 < 3 ? 0 : 1]);
        await expect.poll(() => face.evaluate(terrainCenterOffset)).toBeLessThanOrEqual(.5);
        await expect.poll(() => face.evaluate(node => {
          const graphic = node.closest('.hex-material') as SVGGraphicsElement, terrain = node as SVGGraphicsElement;
          const radius = Math.abs(graphic.querySelector<SVGPolygonElement>('clipPath polygon')!.points.getItem(0).y);
          const polygons = [...node.querySelectorAll<SVGPolygonElement>('polygon')];
          return Array.from({ length: 6 }, (_, side) => {
            const angle = (side * 60 - 60) * Math.PI / 180;
            const probe = new DOMPoint(Math.cos(angle) * radius * .72, Math.sin(angle) * radius * .72).matrixTransform(graphic.getScreenCTM()!).matrixTransform(terrain.getScreenCTM()!.inverse());
            const polygon = polygons.find(polygon => polygon.isPointInFill(probe));
            return polygon?.getAttribute('fill')?.match(/-(forest|mountain|prairie|wetland|river)\)/)?.[1] ?? '';
          });
        })).toEqual(expected);
      }
      const current = await rects(page); for (const name of ['board', 'actions', 'primary']) for (const key of ['top', 'left', 'width', 'height']) expect(Math.abs(current[name][key] - original[name][key])).toBeLessThanOrEqual(1);
      if (step === 1 || step === 6) await page.screenshot({ path: info.outputPath(`rotation-${width}-${step}.png`) });
    }
    await page.getByRole('button', { name: '放归动物', exact: true }).click();
    await page.getByRole('button', { name: '确认回合', exact: true }).click();
    await expect.poll(() => views.at(-1)?.playerData[views.at(-1)!.playerId].turns).toBe(1);
    const committed = views.at(-1)!.playerData[initial.playerId].board.find(cell => cell.id === tile.id)!;
    expect(committed.rotation).toBe(1);
    const placed = page.locator(`.board-svg [data-hex=tile][data-cell="${point}"]`);
    await expect(placed).toBeVisible();
    await expect.poll(() => placed.locator('.terrain-face').evaluate(terrainCenterOffset)).toBeLessThanOrEqual(.5);
    await info.attach('rotation-commit.json', { body: JSON.stringify({ tile, committed }), contentType: 'application/json' });
  });
}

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


for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`Cascadia effects performance ${width}: cached geometry, background cadence and lifecycle`, async ({ page }, info) => {
    await page.setViewportSize({ width, height }); const views: CascadiaRoomView[] = [];
    await page.addInitScript(() => {
      const probe = window.__cascadiaEffectsProbe = { watch: false, moves: false, reads: 0, gradients: 0, ambient: 0, action: 0 };
      document.addEventListener('pointermove', () => { if (probe.moves) probe.watch = true; }, true);
      document.addEventListener('pointermove', () => { if (probe.moves) probe.watch = false; });
      const rect = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function () { if (probe.watch && this.matches('.board-svg,.particle-layer,.cascadia-map')) probe.reads++; return rect.call(this); };
      const gradient = CanvasRenderingContext2D.prototype.createRadialGradient;
      CanvasRenderingContext2D.prototype.createRadialGradient = function (...args) { if (this.canvas.matches('.particle-layer')) probe.gradients++; return gradient.apply(this, args); };
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect = function (...args) { if (this.canvas.matches('.particle-layer')) { if (this.canvas.classList.contains('ambient-particles')) probe.ambient++; else probe.action++; } return clear.apply(this, args); };
      let hidden = false;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
      window.__setCascadiaVisibility = value => { hidden = value; document.dispatchEvent(new Event('visibilitychange')); };
    });
    await connectCascadia(page, views, engine!); await page.goto('/game/cascadia/match?roomID=PREVIEW-CASCADIA');
    await page.getByRole('button', { name: '开始旅程', exact: true }).click(); await page.getByRole('button', { name: /确认开局/ }).click();
    await expect(page.getByRole('button', { name: '选择组合 1', exact: true })).toBeEnabled();
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
    const initial = views.at(-1)!, original = await rects(page), action = page.locator('.action-particles'), ambient = page.locator('.ambient-particles');
    const reads = await page.evaluate(() => { const p = window.__cascadiaEffectsProbe; p.reads = 0; p.gradients = 0; p.watch = true; document.querySelector<HTMLButtonElement>('[aria-label="选择组合 1"]')!.click(); p.watch = false; return p.reads; });
    expect(reads).toBe(0);
    const bounds = (await page.locator('.board-svg').boundingBox())!, x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
    const input = await page.context().newCDPSession(page);
    await page.evaluate(() => { window.__cascadiaEffectsProbe.reads = 0; window.__cascadiaEffectsProbe.moves = true; });
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x - 20, y, id: 1 }, { x: x + 20, y, id: 2 }] });
    for (let step = 1; step <= 12; step++) await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 20 - step, y, id: 1 }, { x: x + 20 + step, y, id: 2 }] });
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await input.detach();
    expect(await page.evaluate(() => { window.__cascadiaEffectsProbe.moves = false; window.__cascadiaEffectsProbe.watch = false; return window.__cascadiaEffectsProbe.reads; })).toBe(0);
    await page.waitForTimeout(2500);
    expect(await page.evaluate(() => window.__cascadiaEffectsProbe.gradients)).toBe(0);
    const cadence = await page.evaluate(async () => { const p = window.__cascadiaEffectsProbe; p.ambient = 0; p.action = 0; const start = performance.now(); await new Promise(resolve => setTimeout(resolve, 600)); return { elapsed: performance.now() - start, frames: p.ambient, action: p.action }; });
    expect(cadence.frames).toBeGreaterThan(0); expect(cadence.frames).toBeLessThanOrEqual(cadence.elapsed / 32.8 + 2); expect(cadence.action).toBe(0);
    await page.getByRole('button', { name: '重选', exact: true }).click(); await page.getByRole('button', { name: '选择组合 1', exact: true }).click();
    await expect.poll(async () => Number(await action.getAttribute('data-particles'))).toBeGreaterThan(0);
    await page.evaluate(() => window.__setCascadiaVisibility(true)); await expect(action).toHaveAttribute('data-particles', '0');
    await page.getByRole('button', { name: '重选', exact: true }).click();
    const different = initial.roomData.marketAnimals.findIndex(animal => animal !== initial.roomData.marketAnimals[0]), next = different > 0 ? different : 1;
    await page.getByRole('button', { name: `选择组合 ${next + 1}`, exact: true }).click(); await expect(action).toHaveAttribute('data-particles', '0');
    await page.evaluate(() => { const p = window.__cascadiaEffectsProbe; p.action = 0; window.__setCascadiaVisibility(false); }); await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__cascadiaEffectsProbe.action)).toBe(0); await expect(action).toHaveAttribute('data-particles', '0');
    await page.emulateMedia({ reducedMotion: 'reduce' }); await expect(ambient).toHaveAttribute('data-ambient', '0');
    await page.evaluate(() => { const p = window.__cascadiaEffectsProbe; p.ambient = 0; p.action = 0; }); await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.__cascadiaEffectsProbe.ambient + window.__cascadiaEffectsProbe.action)).toBe(0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const target = page.locator('.board-svg [data-hex=empty][role=button]').first(); await positionMapCell(page, target); await target.focus(); await target.press('Enter');
    await expect(page.getByRole('tab', { name: '安置动物', exact: true })).toHaveAttribute('aria-selected', 'true');
    const animals = page.locator('.board-svg [data-hex=tile][role=button]'); let animalPoint: string | null = null;
    if (await animals.count()) { animalPoint = await animals.first().getAttribute('data-cell'); await clickMapCell(page, animals.first()); } else await page.getByRole('button', { name: '放归动物', exact: true }).click();
    const ready = await rects(page); for (const name of ['board', 'actions', 'primary']) for (const key of ['top', 'left', 'width', 'height']) expect(Math.abs(ready[name][key] - original[name][key])).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath(`effects-${width}.png`) });
    await page.getByRole('button', { name: '确认回合', exact: true }).click(); await expect.poll(() => views.at(-1)?.playerData[initial.playerId].turns).toBe(1);
    const committed = views.at(-1)!.playerData[initial.playerId].board;
    expect(committed.some(cell => cell.id === initial.roomData.marketTiles[next].id)).toBe(true);
    if (animalPoint) expect(committed.find(cell => `${cell.q},${cell.r}` === animalPoint)?.animal).toBe(initial.roomData.marketAnimals[next]);
    await info.attach('effects-performance.json', { body: JSON.stringify({ cadence, reads, original, ready, committed }), contentType: 'application/json' });
  });
}
