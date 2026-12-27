import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/azul/model/session';

type Packet = { roomID: string; matchID: string; seq: number; view: { azul: GameSnapshot } };
const fixtures = JSON.parse(readFileSync(new URL('./fixtures/azul-round-flow.json', import.meta.url), 'utf8')) as Record<string, Packet>;
async function install(page: Page, initial: string, observe = true) {
  const p = fixtures[initial], v = p.view.azul;
  if (observe) await page.addInitScript(() => localStorage.setItem('azul-auto-observe', '1'));
  let socket: { send: (message: string) => void } | undefined;
  const commands: string[] = [];
  await page.route('**/pam-api/**', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: route.request().url().includes('/auth/profile')
    ? { user_id: v.playerId, display_name: '你', avatar: '', roles: ['player'] }
    : { roomID: p.roomID, gameType: 'azul', ownerPlayerID: v.ownerID, maxPlayers: 4, status: 'playing', visibility: 'private', currentMatchID: p.matchID,
      players: Object.values(v.roomData.players), metrics: { azul: { progressCurrent: 0, progressTotal: 0 } } } } }));
  await page.routeWebSocket(() => true, async ws => { socket = ws; ws.onMessage(message => commands.push(String(message))); await new Promise(resolve => setTimeout(resolve, 100)); ws.send(JSON.stringify(p)); });
  await page.goto(`/game/azul/match?roomID=${p.roomID}`); await expect(page.locator('[data-game-match-topbar]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return { commands, send: (key: string) => socket!.send(JSON.stringify(fixtures[key])) };
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Azul AI pick and placement reuse one stable artwork dialog at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport); const stream = await install(page, 'ai_move_1');
    const actor = fixtures.ai_move_2.view.azul.roomData.lastAction!.playerID;
    const name = fixtures.ai_move_2.view.azul.roomData.players[actor].displayName;
    const first = page.getByRole('dialog', { name: `${name}的本回合` }); await expect(first).toBeVisible();
    await first.evaluate(async node => { await Promise.all(node.getAnimations().map(animation => animation.finished.catch(() => undefined))); });
    const sheet = (await first.elementHandle())!, before = (await first.boundingBox())!;
    const clock = new Date();
    await page.clock.install({ time: clock });
    await page.clock.pauseAt(new Date(clock.getTime() + 1000));
    stream.send('ai_move_2');
    const summary = first.locator('[data-azul-take-stage]'), canvas = first.locator('canvas[data-azul-motion="take"]');
    for (let frame = 0; frame < 60; frame++) {
      await page.clock.runFor(16);
      await page.waitForTimeout(10);
      if (await canvas.count() === 1 && await canvas.getAttribute('data-painted') === 'true') break;
    }
    await expect(summary).toHaveAttribute('data-azul-take-stage', 'selected');
    await expect(canvas).toHaveAttribute('data-painted', 'true');
    const action = fixtures.ai_move_2.view.azul.roomData.lastAction!;
    await expect(first.locator(`[data-azul-pattern-row="${action.row}"] .az-tile-recent`)).toHaveCount(0);
    await page.clock.runFor(500);
    await expect(summary).toHaveAttribute('data-azul-take-stage', 'placing');
    await page.clock.runFor(32);
    await expect(first.locator('.az-motion-arriving')).not.toHaveCount(0);
    await page.clock.runFor(1000);
    await expect(summary).toHaveAttribute('data-azul-take-stage', 'landed');
    await expect(first.locator('.az-motion-arriving')).toHaveCount(0);
    for (let frame = 0; frame < 90 && await canvas.count(); frame++) await page.clock.runFor(16);
    await expect(canvas).toHaveCount(0);
    await page.screenshot({ path: test.info().outputPath(`ai-picked-${viewport.width}.png`) });
    expect(await sheet.evaluate(node => node.isConnected)).toBe(true);
    stream.send('ai_move_3');
    await page.clock.runFor(32);
    const nextActor = fixtures.ai_move_3.view.azul.roomData.lastAction!.playerID;
    const next = page.getByRole('dialog', { name: `${fixtures.ai_move_3.view.azul.roomData.players[nextActor].displayName}的本回合` });
    await expect(next).toBeVisible(); expect(await sheet.evaluate(node => node.isConnected)).toBe(true);
    await expect(page.getByRole('dialog')).toHaveCount(1);
    const after = (await next.boundingBox())!;
    for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(after[key] - before[key])).toBeLessThanOrEqual(.5);
    await next.getByRole('button', { name: '关闭面板' }).click(); await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
}

test('Azul last AI placement precedes the wall-first round review', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, 'ai_before_settlement');
  const action = fixtures.ai_settled.view.azul.roomData.lastAction!, name = fixtures.ai_settled.view.azul.roomData.players[action.playerID].displayName;
  const dialog = page.getByRole('dialog', { name: `${name}的本回合` }); await expect(dialog).toBeVisible();
  // Record short-lived stages in the browser; interval polling can miss placement.
  await dialog.evaluate(sheet=>{
    const state={stages:[] as string[],connectedDuringPlacement:false};
    (window as unknown as {azulRoundStages:typeof state}).azulRoundStages=state;
    const capture=()=>{
      const stage=sheet.querySelector('[data-azul-take-stage]')?.getAttribute('data-azul-take-stage');
      if(stage&&state.stages.at(-1)!==stage)state.stages.push(stage);
      if(stage==='placing')state.connectedDuringPlacement=sheet.isConnected;
    };
    capture();const observer=new MutationObserver(capture);
    observer.observe(sheet,{subtree:true,childList:true,attributes:true,attributeFilter:['data-azul-take-stage']});
  });
  stream.send('ai_settled');
  const readStages=()=>page.evaluate(()=>(window as unknown as {azulRoundStages:{stages:string[],connectedDuringPlacement:boolean}}).azulRoundStages);
  await expect.poll(async()=>(await readStages()).stages).toContain('placing');
  const observed=await readStages();expect(observed.stages.indexOf('selected')).toBeGreaterThanOrEqual(0);
  expect(observed.stages.indexOf('placing')).toBeGreaterThan(observed.stages.indexOf('selected'));
  expect(observed.connectedDuringPlacement).toBe(true);
  await expect(dialog).toHaveCount(0);
  const review = page.getByRole('region', { name: '轮末上墙与计分', exact: true }); await expect(review).toBeVisible();
  const artwork = review.locator('.az-round-artwork'), cards = review.locator('.az-round-summary');
  expect((await artwork.boundingBox())!.y).toBeLessThan((await cards.boundingBox())!.y);
  await expect(page.locator('[data-game-match-topbar]').getByRole('timer')).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('wall-first.png') });
});

test('Azul waits for both humans and excludes AI from round confirmation', async ({ page, context }) => {
  const other = await context.newPage(); await page.setViewportSize({ width: 390, height: 844 }); await other.setViewportSize({ width: 390, height: 844 });
  const first = await install(page, 'ready_1_before', false), second = await install(other, 'ready_2_before', false);
  for (const current of [page, other]) {
    await expect(current.locator('.az-round-confirm-progress')).toHaveText('真人确认 0/2');
    await expect(current.locator('[data-game-match-topbar]').getByRole('timer')).toHaveCount(0);
    await expect(current.getByRole('button', { name: '开始下一轮', exact: true })).toBeEnabled();
  }
  await page.getByRole('button', { name: '开始下一轮', exact: true }).click();
  await expect.poll(() => first.commands.filter(message => message.includes('game_next_round')).length).toBe(1);
  first.send('ready_1_one'); second.send('ready_2_one');
  await expect(page.getByRole('button', { name: '已确认，等待同桌', exact: true })).toBeDisabled();
  await expect(other.getByRole('button', { name: '开始下一轮', exact: true })).toBeEnabled();
  for (const current of [page, other]) { await expect(current.locator('.az-round-confirm-progress')).toHaveText('真人确认 1/2'); await expect(current.locator('[data-game-match-topbar]')).toContainText('第 1 轮'); }
  await other.getByRole('button', { name: '开始下一轮', exact: true }).click();
  await expect.poll(() => second.commands.filter(message => message.includes('game_next_round')).length).toBe(1);
  first.send('ready_1_next'); second.send('ready_2_next');
  for (const current of [page, other]) { await expect(current.locator('[data-game-match-topbar]')).toContainText('第 2 轮'); await expect(current.locator('.az-round-review')).toHaveCount(0); }
  await other.close();
});
