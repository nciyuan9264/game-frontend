import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { GameSnapshot } from '../src/features/azul/model/session';

type Packet = { roomID: string; matchID: string; seq: number; view: { azul: GameSnapshot } };
// Timer packets and deadlines were emitted by the Azul v3 engine.
const timerFixtures = JSON.parse(readFileSync(new URL('../src/features/azul/model/roundTimer.fixture.json', import.meta.url), 'utf8')) as {
  transitionDeadlines: Record<string, string>; packets: Record<string, Packet>;
};
const fixtures = {
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-observer.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-motion.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-round-flow.json', import.meta.url), 'utf8')),
  ...timerFixtures.packets,
  ...JSON.parse(readFileSync(new URL('../src/features/azul/model/finalMotion.fixture.json', import.meta.url), 'utf8')),
} as Record<string, Packet>;
for (const [key, deadline] of Object.entries(timerFixtures.transitionDeadlines)) fixtures[key].view.azul.roomData.transitionDeadline = deadline;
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

async function sampleArtworkBrightness(page: Page) {
  await page.evaluate(() => {
    const root = window as unknown as { artworkSamples: { opacity: string; filter: string }[] };
    root.artworkSamples = [];
    const sample = () => {
      const board = document.querySelector('.az-player-board');
      for (let node = board; node && !node.matches('[data-game-play-content]'); node = node.parentElement) {
        const style = getComputedStyle(node); root.artworkSamples.push({ opacity: style.opacity, filter: style.filter });
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test('Azul AI pick and placement use one stable inline artwork at ' + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport); const stream = await install(page, 'ai_move_1');
    const wrapper = page.locator('[data-azul-viewed-player]'), board = page.locator('.az-player-board');
    const element = (await board.elementHandle())!, before = (await board.boundingBox())!;
    stream.send('ai_move_2');
    const actor = fixtures.ai_move_2.view.azul.roomData.lastAction!.playerID;
    await expect(wrapper).toHaveAttribute('data-azul-viewed-player', actor);
    const canvas = page.locator('canvas[data-azul-motion="take"]');
    await expect(canvas).toHaveAttribute('data-painted', 'true');
    await expect(wrapper).toHaveAttribute('data-azul-take-stage', 'placing');
    await expect(wrapper).toHaveAttribute('data-azul-take-stage', 'landed');
    await expect(canvas).toHaveCount(0);
    expect(await element.evaluate(node => node.isConnected)).toBe(true);
    stream.send('ai_move_3');
    await expect(wrapper).toHaveAttribute('data-azul-viewed-player', fixtures.ai_move_3.view.azul.roomData.lastAction!.playerID);
    const after = (await board.boundingBox())!;
    for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(after[key] - before[key])).toBeLessThanOrEqual(1);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.screenshot({ path: test.info().outputPath('ai-inline-placement.png') });
  });
}

test('Azul last AI placement precedes the wall-first round review', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, 'ai_before_settlement');
  stream.send('ai_settled');
  await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', fixtures.ai_settled.view.azul.roomData.lastAction!.playerID);
  await expect(page.locator('canvas[data-azul-motion="take"]')).toHaveAttribute('data-painted', 'true');
  await expect(page.getByRole('heading', { name: '轮末上墙' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '轮末上墙' })).toBeVisible();
  const board = await page.locator('.az-player-board').boundingBox(), ledger = await page.locator('.az-round-summary').boundingBox();
  expect(board!.y).toBeLessThan(ledger!.y);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('[data-game-match-topbar]').getByRole('timer')).toHaveCount(1);
});

test('Azul waits for both humans and excludes AI from round confirmation', async ({ page, context }) => {
  const other = await context.newPage(); await page.setViewportSize({ width: 390, height: 844 }); await other.setViewportSize({ width: 390, height: 844 });
  for (const current of [page, other]) {
    await current.clock.install({ time: new Date('2026-12-26T12:00:01Z') });
    await current.clock.setFixedTime(new Date('2026-12-26T12:00:01Z'));
  }
  const first = await install(page, 'ready_1_before', false), second = await install(other, 'ready_2_before', false);
  for (const current of [page, other]) {
    await expect(current.locator('.az-round-confirm-progress')).toHaveText('真人确认 0/2');
    await expect(current.locator('[data-game-match-topbar]').getByRole('timer')).toHaveText('00:30');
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


test('Azul factory cards retain their size and position when five offers become four', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, '2_initial');
  const measure = () => page.locator('.az-factory-card').evaluateAll(nodes => Object.fromEntries(nodes.map(node => {
    const { x, y, width, height } = node.getBoundingClientRect(); return [node.getAttribute('data-azul-factory'), { x, y, width, height }];
  })));
  await expect(page.locator('.az-factory-card')).toHaveCount(5);
  const before = await measure(); stream.send('2_move_1');
  await expect(page.locator('canvas[data-azul-motion="take"]')).toHaveAttribute('data-painted', 'true');
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(page.locator('.az-factory-card')).toHaveCount(4);
  for (const [id, rect] of Object.entries(await measure())) for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(rect[key] - before[id][key])).toBeLessThanOrEqual(1);
  await page.screenshot({ path: test.info().outputPath('four-fixed-factories.png') });
});

test('Azul slows flights and holds AI selection and landing before changing players', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, 'ai_move_1');
  const clock = new Date(); await page.clock.install({ time: clock }); await page.clock.pauseAt(new Date(clock.getTime() + 1000));
  stream.send('ai_move_2'); const canvas = page.locator('canvas[data-azul-motion="take"]');
  for (let frame = 0; frame < 600; frame++) {
    await page.clock.runFor(16); await page.waitForTimeout(10);
    if (await canvas.count() === 1 && await canvas.getAttribute('data-painted') === 'true') break;
  }
  await expect(canvas).toHaveAttribute('data-painted', 'true');
  const sample = () => canvas.evaluate(node => ({ time: performance.now(), elapsed: Number((node as HTMLCanvasElement).dataset.elapsed) }));
  const before = await sample(); await page.clock.runFor(400); const after = await sample();
  const pace = (after.elapsed - before.elapsed) / (after.time - before.time);
  expect(pace).toBeGreaterThan(.65); expect(pace).toBeLessThan(.75);
  await expect(canvas).toHaveAttribute('data-take-stage', 'preparing');
  await expect(page.locator('.az-source-selected')).toHaveCount(0);
  await page.clock.runFor(700);
  await expect(canvas).toHaveAttribute('data-take-stage', 'selected');
  await expect(page.locator('.az-source-selected')).toHaveCount(1);
  const actor = fixtures.ai_move_2.view.azul.roomData.lastAction!.playerID;
  await expect(page.locator('.az-player-strip .az-current')).toHaveAttribute('data-azul-player', actor);
  await page.clock.runFor(1700); await expect(canvas).toHaveAttribute('data-take-stage', 'selected');
  await page.clock.runFor(400); await expect(canvas).toHaveAttribute('data-take-stage', 'placing');
  await page.clock.runFor(1000); await expect(canvas).toHaveAttribute('data-take-stage', 'landed');
  await expect(page.locator('.az-player-strip .az-current')).toHaveAttribute('data-azul-player', actor);
  await page.clock.runFor(300); await expect(canvas).toHaveCount(1);
  await page.clock.runFor(1600); await expect(canvas).toHaveCount(0); await expect(page.locator('.az-motion-arriving')).toHaveCount(0);
  await expect(page.locator('.az-player-strip .az-current')).toHaveAttribute('data-azul-player', fixtures.ai_move_2.view.azul.roomData.currentPlayer);
});

test('Azul slides old artwork left and new artwork right without dimming or shifting the frame', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await install(page, '4_initial');
  const wrapper = page.locator('[data-azul-viewed-player]'), board = page.locator('.az-player-board');
  const element = (await board.elementHandle())!, before = (await board.boundingBox())!;
  await page.clock.install(); await page.clock.pauseAt(new Date(Date.now() + 1000));
  await page.locator('.az-player-strip > button').nth(1).click();
  await page.clock.runFor(32);
  await expect(wrapper).toHaveAttribute('data-azul-artwork-transition', 'running');
  await page.clock.runFor(160);
  const appearance = await wrapper.evaluate(node => ({
    opacity: getComputedStyle(node).opacity, filter: getComputedStyle(node).filter,
    incoming: node.querySelector('.az-board-row')!.getAnimations().map(animation => (animation.effect as KeyframeEffect).getKeyframes()),
    outgoing: node.querySelector('[data-azul-artwork-exit]')!.getAnimations().map(animation => (animation.effect as KeyframeEffect).getKeyframes()),
  }));
  expect(appearance.opacity).toBe('1'); expect(appearance.filter).toBe('none');
  expect(appearance.incoming[0][0].transform).toMatch(/^translateX\([\d.]+px\)$/);
  expect(appearance.outgoing[0][1].transform).toMatch(/^translateX\(-[\d.]+px\)$/);
  await page.screenshot({ path: test.info().outputPath('artwork-slide.png') });
  await page.clock.runFor(300);
  await expect(wrapper).toHaveAttribute('data-azul-artwork-transition', 'running');
  await page.clock.runFor(200);
  await expect(wrapper).not.toHaveAttribute('data-azul-artwork-transition', 'running');
  await expect(page.locator('[data-azul-artwork-exit]')).toHaveCount(0);
  expect(await element.evaluate(node => node.isConnected)).toBe(true);
  const after = (await board.boundingBox())!;
  for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(after[key] - before[key])).toBeLessThanOrEqual(1);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('Azul keeps the artwork fully opaque through player switches, confirmation and AI picking', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, '4_initial');
  await sampleArtworkBrightness(page);
  await page.locator('.az-player-strip > button').nth(1).click();
  await expect(page.locator('[data-azul-artwork-transition="running"]')).toHaveCount(1);
  await page.locator('.az-player-strip > button').first().click();
  await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
  await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).click();
  await page.getByRole('button', { name: '放入第 2 行', exact: true }).click();
  await page.getByRole('button', { name: '确认拿砖 · 第 2 行', exact: true }).click();
  await expect.poll(() => stream.commands.filter(message => message.includes('game_take_tiles')).length).toBe(1);
  stream.send('4_move_1');
  const canvas = page.locator('canvas[data-azul-motion="take"]');
  await expect(canvas).toHaveAttribute('data-painted', 'true');
  await expect(page.locator('[data-azul-artwork-transition="running"]')).toHaveCount(0);
  await expect(canvas).toHaveCount(0);
  stream.send('4_move_2');
  await expect(canvas).toHaveAttribute('data-take-stage', 'placing');
  await expect(canvas).toHaveCount(0);
  const samples = await page.evaluate(() => (window as unknown as { artworkSamples: { opacity: string; filter: string }[] }).artworkSamples);
  expect(samples.length).toBeGreaterThan(60);
  expect(samples.filter(sample => sample.opacity !== '1' || sample.filter !== 'none')).toEqual([]);
  const aiPage = await page.context().newPage(); await aiPage.setViewportSize({ width: 390, height: 844 });
  const aiStream = await install(aiPage, 'ai_move_1'); await sampleArtworkBrightness(aiPage);
  aiStream.send('ai_move_2'); const aiCanvas = aiPage.locator('canvas[data-azul-motion="take"]');
  await expect(aiCanvas).toHaveAttribute('data-take-stage', 'selected');
  await expect(aiCanvas).toHaveAttribute('data-take-stage', 'placing');
  await expect(aiCanvas).toHaveCount(0);
  const aiSamples = await aiPage.evaluate(() => (window as unknown as { artworkSamples: { opacity: string; filter: string }[] }).artworkSamples);
  expect(aiSamples.length).toBeGreaterThan(60);
  expect(aiSamples.filter(sample => sample.opacity !== '1' || sample.filter !== 'none')).toEqual([]);
  await aiPage.close();
});

test('Azul queues consecutive confirmed actions until each landing hold finishes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, 'ai_move_1');
  const time = new Date(); await page.clock.install({ time }); await page.clock.pauseAt(new Date(time.getTime() + 1000));
  stream.send('ai_move_2'); const canvas = page.locator('canvas[data-azul-motion="take"]');
  for (let frame = 0; frame < 60; frame++) {
    await page.clock.runFor(16); await page.waitForTimeout(10);
    if (await canvas.count() === 1 && await canvas.getAttribute('data-painted') === 'true') break;
  }
  await expect(canvas).toHaveAttribute('data-painted', 'true');
  const scene = await canvas.getAttribute('data-scene');
  stream.send('ai_move_3');
  await expect(canvas).toHaveAttribute('data-scene', scene!);
  await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', fixtures.ai_move_2.view.azul.roomData.lastAction!.playerID);
  await page.clock.runFor(2000); await expect(canvas).toHaveAttribute('data-scene', scene!);
  await page.clock.runFor(3500);
  await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', fixtures.ai_move_3.view.azul.roomData.lastAction!.playerID);
  for (let frame = 0; frame < 60; frame++) {
    await page.clock.runFor(16); await page.waitForTimeout(10);
    if (await canvas.count() && await canvas.getAttribute('data-scene') !== scene && await canvas.getAttribute('data-painted') === 'true') break;
  }
  await expect(canvas).toHaveAttribute('data-painted', 'true');
  await expect(canvas).not.toHaveAttribute('data-scene', scene!);
  await page.clock.runFor(6000); await expect(canvas).toHaveCount(0);
  await expect(page.locator('.az-motion-arriving')).toHaveCount(0);
});

test('Azul thirty-second round timer stays shared after confirmation and waits for authoritative advancement', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const time = new Date(Date.parse(fixtures.timer_before.view.azul.roomData.transitionDeadline!) - 30000);
  await page.clock.install({ time }); await page.clock.pauseAt(new Date(time.getTime() + 1000));
  const stream = await install(page, 'timer_before');
  const timer = page.locator('[data-game-match-topbar]').getByRole('timer');
  await expect(timer).toHaveText('00:29');
  await page.getByRole('button', { name: '开始下一轮', exact: true }).click(); stream.send('timer_one');
  await expect(page.getByRole('button', { name: '已确认，等待同桌', exact: true })).toBeDisabled();
  await expect(timer).toHaveText('00:29');
  await page.clock.runFor(29000);
  await expect(page.locator('[data-game-match-topbar]')).toContainText('第 1 轮');
  expect(stream.commands.filter(message => message.includes('game_next_round'))).toHaveLength(1);
  stream.send('timer_next');
  await expect(page.locator('[data-game-match-topbar]')).toContainText('第 2 轮');
  await expect(page.locator('.az-round-review')).toHaveCount(0);
});

test('Azul round scoring animates slower and keeps expanded ledger cards while switching artwork', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, '4_before_settlement');
  const time = new Date(); await page.clock.install({ time }); await page.clock.pauseAt(new Date(time.getTime() + 1000));
  stream.send('4_settled'); const canvas = page.locator('canvas[data-azul-motion="wall"]');
  for (let frame = 0; frame < 600; frame++) {
    await page.clock.runFor(16); await page.waitForTimeout(10);
    if (await canvas.count() === 1 && await canvas.getAttribute('data-painted') === 'true') break;
  }
  await expect(canvas).toHaveAttribute('data-painted', 'true');
  const sample = () => canvas.evaluate(node => ({ time: performance.now(), elapsed: Number((node as HTMLCanvasElement).dataset.elapsed) }));
  const before = await sample(); await page.clock.runFor(400); const after = await sample();
  const pace = (after.elapsed - before.elapsed) / (after.time - before.time);
  expect(pace).toBeGreaterThan(.5); expect(pace).toBeLessThan(.6);
  await page.clock.runFor(1800); await expect(canvas).toHaveCount(1);
  await page.clock.runFor(12000); await expect(canvas).toHaveCount(0);
  const first = page.locator('.az-round-card').first(), element = (await first.elementHandle())!;
  await first.locator('.az-round-moves > summary').click();
  await page.locator('.az-player-strip > button').nth(1).click();
  await expect(first.locator('.az-round-moves')).toHaveAttribute('open', '');
  expect(await element.evaluate(node => node.isConnected)).toBe(true);
});

test('Azul holds human landing for one second before sliding to the next player', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, '4_initial');
  const time = new Date(); await page.clock.install({ time }); await page.clock.pauseAt(new Date(time.getTime() + 1000));
  stream.send('4_move_1'); const canvas = page.locator('canvas[data-azul-motion="take"]');
  for (let frame = 0; frame < 160; frame++) {
    await page.clock.runFor(16); await page.waitForTimeout(10);
    if (await canvas.count() && await canvas.getAttribute('data-take-stage') === 'landed') break;
  }
  await expect(canvas).toHaveAttribute('data-take-stage', 'landed');
  const actor = fixtures['4_move_1'].view.azul.roomData.lastAction!.playerID;
  await page.clock.runFor(900);
  await expect(canvas).toHaveCount(1);
  await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', actor);
  await page.clock.runFor(200);
  await expect(canvas).toHaveCount(0);
  await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', fixtures['4_move_1'].view.azul.roomData.currentPlayer);
});

test('Azul waits for the preceding AI and artwork slide before showing the human countdown', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, 'ai_move_3');
  const deadline = fixtures.ai_move_4.view.azul.roomData.turnDeadline!;
  const time = new Date(Date.parse(deadline) - 60000); await page.clock.install({ time }); await page.clock.pauseAt(new Date(time.getTime() + 1000));
  stream.send('ai_move_4'); const canvas = page.locator('canvas[data-azul-motion="take"]');
  const timer = page.locator('[data-game-match-topbar]').getByRole('timer');
  for (let frame = 0; frame < 60; frame++) {
    await page.clock.runFor(16); await page.waitForTimeout(10);
    if (await canvas.count() && await canvas.getAttribute('data-painted') === 'true') break;
  }
  await expect(canvas).toHaveAttribute('data-painted', 'true');
  await expect(timer).toHaveCount(0);
  await expect(page.locator('[data-game-match-topbar]')).not.toContainText('正在对局');
  for (let frame = 0; frame < 120; frame++) {
    await page.clock.runFor(50); await page.waitForTimeout(10);
    if (!await canvas.count()) break;
  }
  await expect(canvas).toHaveCount(0); await page.clock.runFor(32);
  await expect(page.locator('[data-azul-artwork-transition="running"]')).toHaveCount(1);
  await expect(timer).toHaveCount(0);
  await expect(page.locator('[data-game-match-topbar]')).not.toContainText('正在对局');
  await page.clock.runFor(700);
  await expect(page.locator('[data-azul-artwork-transition="running"]')).toHaveCount(0);
  const seconds = await page.evaluate(end => Math.ceil((Date.parse(end) - Date.now()) / 1000), deadline);
  await expect(timer).toHaveText('00:' + String(seconds).padStart(2, '0'));
  expect(seconds).toBeLessThan(60);
  await expect(page.locator('.az-factory-card').first()).toBeEnabled();
});

test('Azul waits two seconds after final wall scoring before entering the final results', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const stream = await install(page, 'final_before');
  const time = new Date(); await page.clock.install({ time }); await page.clock.pauseAt(new Date(time.getTime() + 1000));
  stream.send('final_end'); const wall = page.locator('canvas[data-azul-motion="wall"]');
  for (let frame = 0; frame < 60; frame++) {
    await page.clock.runFor(200); await page.waitForTimeout(10);
    if (await wall.count() && await wall.getAttribute('data-painted') === 'true') break;
  }
  await expect(wall).toHaveAttribute('data-painted', 'true');
  for (let frame = 0; frame < 200; frame++) {
    await page.clock.runFor(50); await page.waitForTimeout(10);
    if (!await wall.count()) break;
  }
  await expect(wall).toHaveCount(0);
  await page.clock.runFor(1900); await expect(page.locator('.az-round-review')).toBeVisible();
  await page.clock.runFor(150); await expect(page.locator('.az-round-review')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '再来一局', exact: true })).toBeVisible();
});
