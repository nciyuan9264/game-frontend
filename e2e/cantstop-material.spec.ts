import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';
const states = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')) as Record<string, { phase: string; view: CompositionSnapshot }[]>;
test.describe.configure({ mode: 'parallel' });
async function open(page: Page, width: number, height: number, phase: string) {
 await page.setViewportSize({ width, height });
 const snapshot = structuredClone(states.cantstop.find(state => state.phase === phase)!.view);
 const game = await installCompositionGame(page, 'cantstop', { playSnapshot: snapshot }); game.startPlay();
 await page.goto(`/game/cantstop/match?roomID=${game.roomID}`); await expect(page.getByTestId('cantstop-play')).toBeVisible(); await page.evaluate(() => document.fonts.ready);
}
const material = (node: Locator) => node.evaluate(el => {
 const s = getComputedStyle(el); return { background: s.backgroundColor, border: s.borderTopColor, width: s.borderTopWidth, radius: s.borderRadius, shadow: s.boxShadow,
  size: s.fontSize, weight: s.fontWeight, line: s.lineHeight, opacity: s.opacity, padding: s.padding, transform: s.transform };
});
for (const [width, height] of [[320, 568], [390, 844]]) {
 test(`${width}: primary normal, disabled, hover and pressed textures match the prototype`, async ({ page }, info) => {
  await open(page, width, height, 'choose'); const action = page.getByTestId('cantstop-advance');
  await expect(action).toBeDisabled(); expect(await material(action)).toMatchObject({ background: 'rgb(209, 184, 162)', radius: '11px', shadow: 'rgb(200, 174, 151) 0px 3px 0px 0px', opacity: '1', weight: '600' });
  const choice = page.getByTestId('cantstop-option-0'); await choice.click(); await page.mouse.move(0, 0); await expect(action).toBeEnabled();
  await expect.poll(async () => (await material(action)).background).toBe('rgb(185, 99, 64)');
  expect(await material(action)).toMatchObject({ border: 'rgb(183, 99, 64)', width: '1px', radius: '11px', shadow: 'rgb(151, 78, 49) 0px 3px 0px 0px', size: `${width === 320 ? 13 : 14}px`, weight: '600', line: width === 320 ? '15.6px' : '16.8px', opacity: '1' });
  await expect.poll(async () => (await material(choice)).background).toBe('rgb(238, 242, 225)');
  expect(await material(choice)).toMatchObject({ border: 'rgb(142, 170, 113)', radius: '11px', shadow: 'rgba(142, 170, 113, 0.376) 0px 0px 0px 0.5px inset' });
  await choice.hover(); expect((await material(choice)).background).toBe('rgb(238, 242, 225)');
  await expect(choice.locator('.cs-selection-circle svg')).toHaveAttribute('stroke-width', '3');
  const before = await action.boundingBox(); await action.hover(); await expect.poll(async () => (await material(action)).background).toBe('rgb(173, 87, 54)');
  await page.mouse.down(); await expect.poll(async () => (await material(action)).shadow).toBe('rgb(151, 78, 49) 0px 1px 0px 0px');
  expect(await action.boundingBox()).toEqual(before); await page.mouse.move(0, 0); await page.mouse.up();
  await page.screenshot({ path: info.outputPath('primary.png') });
 });
 test(`${width}: bank button, task card and numerical typography match the prototype`, async ({ page }, info) => {
  await open(page, width, height, 'decide'); const bank = page.getByTestId('cantstop-bank');
  expect(await material(bank)).toMatchObject({ background: 'rgb(244, 246, 233)', border: 'rgb(148, 164, 138)', width: '1px', radius: '11px', shadow: 'rgb(213, 221, 201) 0px 3px 0px 0px', weight: '600', size: `${width === 320 ? 13 : 14}px` });
  expect(await material(page.locator('.cs-live-decision'))).toMatchObject({ border: 'rgb(229, 225, 208)', radius: '19px', shadow: 'rgba(85, 73, 34, 0.024) 0px 4px 11px 0px' });
  await expect(page.locator('.cs-decision-copy h2')).toHaveCSS('font-weight', '700');
  expect(await page.locator('.cs-gain-count>b').evaluate(el => getComputedStyle(el).fontFamily)).toContain('CantStop Play Manrope');
  await expect(bank.locator('b')).toHaveCSS('font-size', '13px');
  await page.screenshot({ path: info.outputPath('bank.png') });
 });
}
