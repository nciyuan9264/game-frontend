import { test, expect, type Page } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { readFileSync } from 'node:fs';
import { installCompositionGame, type CompositionSnapshot } from './helpers/game-composition';

test.describe.configure({ mode: 'parallel' });
const frames = '[data-game-room-page],[data-game-room-actions],[data-game-match-viewport],[data-game-board-area],[data-game-board-actions],.warchest-root .board-stage,.warchest-root .command-dock';
const geometry = (page: Page, initialize = false) => page.locator(frames).evaluateAll((nodes, initialize) => nodes.map((node, index) => {
  const element = node as HTMLElement;
  if (initialize) element.dataset.recoveryFrame = String(index);
  const r = element.getBoundingClientRect();
  return { id: element.dataset.recoveryFrame, rect: [r.x, r.y, r.width, r.height] };
}), initialize);
const representative = new Set(['goldminer','acquire','azul','hunao','warchest','fugitive','cascadia']);

for (const game of gameCatalog) for (const scene of ['room','play'] as const) {
  const sizes = representative.has(game.key)
    ? [[320,568],[390,844],[1440,900],[2560,1440]] : [[390,844]];
  for (const [width,height] of sizes) test(`${game.key}: ${scene} keeps its frame through recovery ${width}×${height}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    const fixture = await installCompositionGame(page, game.key);
    if (scene === 'play') fixture.startPlay();
    await page.goto(`/game/${game.key}/match?roomID=${fixture.roomID}`);
    await expect(page.locator(scene === 'room' ? '[data-game-room-actions]' : '[data-game-match-viewport]')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const tickets = game.key==='tickettoride' && scene==='play';
    if(tickets) {
      await page.locator('dialog[open] [data-game-dialog-body] button').first().click();
      await expect(page.locator('dialog[open] [data-game-dialog-footer]')).toContainText('已选 1 张');
    }
    await page.clock.install();
    const before = await geometry(page, true);
    expect(before.length).toBeGreaterThanOrEqual(1);
    const check = async () => {
      const after = await geometry(page);
      expect(after.map(frame => frame.id)).toEqual(before.map(frame => frame.id));
      for (let i=0;i<before.length;i++) for(let j=0;j<4;j++)
        expect(Math.abs(before[i].rect[j]-after[i].rect[j])).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollHeight-innerHeight)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    };
    await fixture.interrupt();
    const recovery = page.locator('[data-game-session-recovery]');
    await expect(recovery).toBeVisible();
    await expect(recovery).toContainText('正在恢复连接');
    await expect(recovery.getByRole('button',{name:'重新连接',exact:true})).toHaveCount(0);
    await expect(recovery).toBeInViewport();
    if(tickets) await expect(page.locator('dialog[open] [data-game-session-recovery]')).toBeVisible();
    expect((await recovery.boundingBox())!.height).toBeLessThanOrEqual(120);
    await check();
    if(scene==='room') expect(await page.locator('[data-game-room-actions] button').evaluateAll(buttons=>buttons.every(button=>(button as HTMLButtonElement).disabled))).toBe(true);
    for (const [index,delay] of [1000,2000,4000,8000,8000].entries()) {
      await page.clock.fastForward(delay+1);
      await expect(recovery).toContainText(index===4 ? '连接暂时中断' : `${index+2} / 5`);
    }
    await expect(recovery).toContainText('连接暂时中断');
    const retry = recovery.getByRole('button',{name:'重新连接',exact:true});
    await expect(retry).toBeInViewport();
    expect((await retry.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect((await recovery.boundingBox())!.height).toBeLessThanOrEqual(120);
    await check();
    if((representative.has(game.key)||tickets)&&width===390) await page.screenshot({path:info.outputPath(`${game.key}-${scene}-recovery.png`),animations:'disabled'});
    fixture.resume();
    await retry.click();
    await expect(recovery).toHaveCount(0);
    if(tickets) await expect(page.locator('dialog[open] [data-game-dialog-footer]')).toContainText('已选 1 张');
    await check();
  });
}

for (const game of gameCatalog) test(`${game.key}: initial connection failure offers retry and lobby actions`, async ({ page }) => {
  await page.setViewportSize({ width:390,height:844 });
  const fixture = await installCompositionGame(page, game.key, { offline:true });
  await page.goto(`/game/${game.key}/match?roomID=${fixture.roomID}`);
  const state = page.locator('[data-game-session-terminal]');
  const retry = state.getByRole('button',{name:'重新连接',exact:true});
  await expect(retry).toBeVisible({timeout:45_000});
  await expect(retry).toBeInViewport();
  await expect(state.getByRole('button',{name:'返回大厅',exact:true})).toBeInViewport();
  await expect(page.locator('[data-game-room-page],[data-game-match-viewport]')).toHaveCount(0);
  fixture.resume();
  await retry.click();
  await expect(page.locator('[data-game-room-actions]')).toBeVisible();
  await expect(state).toHaveCount(0);
});

const resultStates = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')) as Record<string, Array<{ key: string; view: CompositionSnapshot }>>;
for (const game of ['goldminer', 'warchest', 'fugitive', 'cascadia']) for (const [width, height] of [[320, 568], [390, 844], [2560, 1440]]) {
  test(`${game}: result keeps its frame and restart action through recovery ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const playSnapshot = resultStates[game].find(state => state.key === 'end')!.view;
    const fixture = await installCompositionGame(page, game, { playSnapshot });
    fixture.startPlay();
    await page.goto(`/game/${game}/match?roomID=${fixture.roomID}`);
    const result = page.locator('[data-game-final-result]');
    const actions = result.locator('[data-game-final-result-actions]');
    const restart = result.locator('[data-game-final-result-action=restart]');
    await expect(result).toBeVisible();
    await expect(restart).toBeEnabled();
    await page.evaluate(() => document.fonts.ready);
    const before = await Promise.all([result.boundingBox(), actions.boundingBox()]);
    await page.clock.install();
    await fixture.interrupt();
    const recovery = page.locator('[data-game-session-recovery]');
    await expect(recovery).toBeVisible();
    await expect(recovery).toBeInViewport();
    await expect(restart).toBeDisabled();
    expect((await recovery.boundingBox())!.height).toBeLessThanOrEqual(120);
    const check = async () => {
      const after = await Promise.all([result.boundingBox(), actions.boundingBox()]);
      for (let i = 0; i < before.length; i++) for (const key of ['x', 'y', 'width', 'height'] as const) {
        expect(Math.abs(before[i]![key] - after[i]![key])).toBeLessThanOrEqual(1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
    };
    await check();
    for (const delay of [1000, 2000, 4000, 8000, 8000]) await page.clock.fastForward(delay + 1);
    const retry = recovery.getByRole('button', { name: '重新连接', exact: true });
    await expect(retry).toBeInViewport();
    expect((await recovery.boundingBox())!.height).toBeLessThanOrEqual(120);
    await check();
    fixture.resume();
    await retry.click();
    await expect(recovery).toHaveCount(0);
    await expect(restart).toBeEnabled();
    await check();
  });
}

test('warchest: a failed rematch remains retryable while connected', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const playSnapshot = resultStates.warchest.find(state => state.key === 'end')!.view;
  const fixture = await installCompositionGame(page, 'warchest', { playSnapshot });
  fixture.startPlay();
  await page.route(`**/pam-api/platform/rooms/${fixture.roomID}/matches`, route => route.fulfill({
    status: 503, json: { status_code: 503, message: '暂时无法创建下一局' },
  }));
  await page.goto(`/game/warchest/match?roomID=${fixture.roomID}`);
  const actions = page.locator('[data-game-final-result-actions]');
  const restart = actions.locator('[data-game-final-result-action=restart]');
  await expect(restart).toBeEnabled();
  const before = await actions.boundingBox();
  await restart.click();
  await expect(page.locator('[data-game-session-recovery]')).toContainText('暂时无法创建下一局');
  await expect(restart).toBeEnabled();
  const after = await actions.boundingBox();
  for (const key of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(before![key] - after![key])).toBeLessThanOrEqual(1);
  }
});

for (const exhausted of [false, true]) test(`warchest: dialog close stays usable during ${exhausted ? 'exhausted' : 'automatic'} recovery`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const fixture = await installCompositionGame(page, 'warchest'); fixture.startPlay();
  await page.goto(`/game/warchest/match?roomID=${fixture.roomID}`);
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('button', { name: '查看对局规则', exact: true }).click();
  const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
  const before = await geometry(page, true);
  await page.clock.install();
  await fixture.interrupt();
  const notice = dialog.locator('[data-game-session-recovery]');
  await expect(notice).toBeVisible();
  if (exhausted) {
    for (const delay of [1000, 2000, 4000, 8000, 8000]) await page.clock.fastForward(delay + 1);
    await expect(notice.getByRole('button', { name: '重新连接', exact: true })).toBeInViewport();
  }
  const header = await dialog.locator('[data-game-dialog-header]').boundingBox();
  const bounds = await notice.boundingBox();
  expect(bounds!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
  expect(bounds!.height).toBeLessThanOrEqual(120);
  await dialog.getByRole('button', { name: '关闭面板' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('[data-game-session-recovery]')).toBeVisible();
  const after = await geometry(page);
  expect(after.map(frame => frame.id)).toEqual(before.map(frame => frame.id));
  for (let i = 0; i < before.length; i++) for (let j = 0; j < 4; j++) {
    expect(Math.abs(before[i].rect[j] - after[i].rect[j])).toBeLessThanOrEqual(1);
  }
});
