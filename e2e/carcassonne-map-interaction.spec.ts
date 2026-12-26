import { expect, test } from '@playwright/test';
import { previewPath } from '../src/features/dev-preview/config';

test.describe.configure({ mode: 'parallel' });
async function readyMap(page: import('@playwright/test').Page) {
  await page.goto(previewPath('carcassonne', 'ui-play', false));
  const map = page.getByRole('img', { name: '地图地块和可放置位置' });
  await expect(map).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(() => map.evaluate(e => Math.abs((e as SVGSVGElement).viewBox.baseVal.width - e.getBoundingClientRect().width))).toBeLessThanOrEqual(1);
  const candidate = page.getByRole('button', { name: '地图候选 A', exact: true });
  for (let r = 0; r < 4 && !await candidate.count(); r++) await page.getByRole('button', { name: '顺时针旋转地块', exact: true }).click();
  return { map, candidate };
}
const frames = (page: import('@playwright/test').Page) => page.evaluate(() => new Promise<void>(resolve => {
  let remaining = 8;
  const frame = () => --remaining ? requestAnimationFrame(frame) : resolve();
  requestAnimationFrame(frame);
}));

for (const [width, height] of [[320,568], [390,844], [390,430], [1440,900]]) {
  test(`Carcassonne ${width}x${height}: held map candidate stays in place and selects on release`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    const { candidate } = await readyMap(page);
    if (width < 768) {
      await expect(page.locator('.cc-candidates')).toHaveCount(0);
      await expect(page.locator('.cc-candidate-pages')).toHaveCount(0);
      expect((await candidate.locator('rect').boundingBox())!.width).toBeGreaterThanOrEqual(43.9);
      const hint=page.locator('.cc-tile-hint');
      await expect(hint).toBeInViewport({ratio:1});
      const copy=await hint.boundingBox(),body=await page.locator('.cc-action-content').boundingBox();
      expect(copy!.y+copy!.height).toBeLessThanOrEqual(body!.y+body!.height+1);
    } else await expect(page.locator('.cc-candidates')).toBeVisible();
    const confirm = page.getByRole('button', { name: '确认地块', exact: true });
    await expect(confirm).toBeDisabled();
    const before = await candidate.boundingBox();
    const camera = await page.locator('.cc-map-viewport > svg > g').getAttribute('transform');
    await page.mouse.move(before!.x + before!.width / 2, before!.y + before!.height / 2);
    await page.mouse.down(); await frames(page);
    expect(await candidate.evaluate(e => e.matches(':active'))).toBe(true);
    const during = await candidate.boundingBox();
    expect(Math.abs(during!.x-before!.x)).toBeLessThan(.5);
    expect(Math.abs(during!.y-before!.y)).toBeLessThan(.5);
    expect(Math.abs(during!.width-before!.width)).toBeLessThan(.5);
    await expect(confirm).toBeDisabled();
    await page.screenshot({ path: info.outputPath(`map-pressed-${width}-${height}.png`) });
    await page.mouse.up(); await frames(page);
    await expect(confirm).toBeEnabled();
    await expect(candidate).toHaveAttribute('aria-pressed', 'true');
    if(width<768){await expect(page.locator('.cc-tile-hint')).toContainText('已预览');await expect(page.locator('.cc-tile-hint')).toBeInViewport({ratio:1});}
    expect(await page.locator('.cc-map-viewport > svg > g').getAttribute('transform')).toBe(camera);
    const after = await candidate.boundingBox();
    expect(Math.abs(after!.x-before!.x)).toBeLessThan(.5);
    expect(Math.abs(after!.y-before!.y)).toBeLessThan(.5);
    await expect(confirm).toBeInViewport({ ratio:1 });
    const topbar = page.locator('[data-game-match-topbar]');
    await expect(topbar.getByRole('timer')).toBeVisible();
    await expect(page.locator('.cc-turn-line')).toContainText('块待抽');
    await expect(page.locator('.cc-turn-line').getByRole('timer')).toHaveCount(0);
    await page.screenshot({ path: info.outputPath(`map-selected-${width}-${height}.png`) });
  });
  test(`Carcassonne ${width}x${height}: readable rules keep footer and map state`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    const { candidate } = await readyMap(page);
    await candidate.click();
    const camera = await page.locator('.cc-map-viewport > svg > g').getAttribute('transform');
    await page.getByRole('button', { name: '对局玩法速查', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('[data-game-rules-summary] li')).toHaveCount(6);
    await dialog.evaluate(e => Promise.all(e.getAnimations().map(a => a.finished)));
    await page.screenshot({ path: info.outputPath(`rules-open-${width}-${height}.png`) });
    const geometry = await dialog.locator('[data-game-rules-summary]').evaluate(e => {
      const items = [...e.querySelectorAll('li')];
      return items.map(item => ({
        title: item.querySelector('h3')!.getBoundingClientRect().x,
        copy: item.querySelector('p')!.getBoundingClientRect().x,
        font: getComputedStyle(item.querySelector('p')!).fontSize,
      }));
    });
    expect(geometry.every(i => i.title === geometry[0].title && i.copy === i.title && i.font === '14px')).toBe(true);
    const footer = dialog.locator('[data-game-dialog-footer]');
    await expect(footer).toBeInViewport({ ratio:1 });
    const before = await footer.boundingBox();
    await dialog.locator('[data-game-dialog-body]').evaluate(e => { e.scrollTop=e.scrollHeight; });
    expect(await footer.boundingBox()).toEqual(before);
    await expect(dialog.getByRole('heading', { name:'区域合并', exact:true })).toBeInViewport();
    await page.screenshot({ path: info.outputPath(`rules-${width}-${height}.png`) });
    await page.getByRole('button', { name:'回到当前对局', exact:true }).click();
    await expect(candidate).toHaveAttribute('aria-pressed','true');
    expect(await page.locator('.cc-map-viewport > svg > g').getAttribute('transform')).toBe(camera);
    await expect(page.getByRole('button', { name:'对局玩法速查', exact:true })).toBeFocused();
  });
}
