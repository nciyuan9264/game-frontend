import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PLAYER_COLORS, ROUTE } from '../src/features/tickettoride/model/catalog';
const fixtures: typeof import('../src/features/dev-preview/tickettoride-fixtures.json') = JSON.parse(readFileSync(new URL('../src/features/dev-preview/tickettoride-fixtures.json', import.meta.url), 'utf8'));

type Scene = 'initial' | 'tickets' | 'play';
function frame(scene: Scene, seq = 2) {
  return { schemaVersion: 2, type: 'ROOM_SYNC', roomID: 'PREVIEW-TICKETTORIDE', matchID: 'preview-tickettoride-r1', seq, view: { tickettoride: structuredClone(fixtures[scene]) } };
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }, { width: 2560, height: 1440 }]) {
  test(`Ticket to Ride ${viewport.width}: built railways stay distinct and visible while filtering`, async ({ page }, info) => {
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize(viewport);
    const { publish, commands } = await prepare(page, 'play');
    const view = fixtures.play, baseline = await rects(page);
    const claimed = page.locator('.tr-map-route.tr-claimed');
    await expect(claimed).toHaveCount(Object.keys(view.roomData.claims).length);
    for (const [id, ownerID] of Object.entries(view.roomData.claims)) {
      const owner = view.roomData.players[ownerID as keyof typeof view.roomData.players];
      const route = page.getByTestId('route-' + id);
      await expect(route).toHaveAttribute('aria-label', new RegExp(`已建成 · ${owner.displayName}的铁路`));
      await expect(route.locator('.tr-built-track')).toHaveCount(1);
      await expect(route.locator('[data-ttr-claimed-car]')).toHaveCount(ROUTE[id].len);
      await expect(route.locator('[data-ttr-owner-symbol]').first()).toHaveText(PLAYER_COLORS[owner.seatIndex].symbol);
    }
    const states = await page.locator('.tr-map-svg>.tr-map-route').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-route-state')));
    expect(states.slice(-Object.keys(view.roomData.claims).length).every(state => state === 'claimed')).toBe(true);
    const contrast = await claimed.first().locator('[data-ttr-car-body]').evaluate(body => {
      const rgb = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const luminance = (color: number[]) => color.map(v => { const n = v / 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; }).reduce((total, n, i) => total + n * [.2126, .7152, .0722][i], 0);
      const outline = luminance(rgb(getComputedStyle(body).stroke));
      const paper = [...document.querySelectorAll('#ttr-tr-map-paper stop')].map(stop => luminance(rgb(getComputedStyle(stop).stopColor)));
      return Math.min(...paper.map(background => (Math.max(background, outline) + .05) / (Math.min(background, outline) + .05)));
    });
    expect(contrast).toBeGreaterThanOrEqual(3);
    await page.screenshot({ path: info.outputPath('built-railways.png') });
    await page.locator('.tr-hand .tr-train-card').first().click();
    await expect(page.locator('.tr-map-route.tr-filtered:not(.tr-claimed)').first()).toHaveCSS('opacity', '0.22');
    expect(await claimed.evaluateAll(nodes => nodes.every(node => getComputedStyle(node).opacity === '1'))).toBe(true);
    expect(await page.locator('.tr-map-route.tr-claimed.tr-filtered').count()).toBe(0);
    const camera = await page.locator('.tr-map-scroll').evaluate(element => ({ x: element.scrollLeft, y: element.scrollTop, width: element.scrollWidth }));
    const sync = frame('play', 3); sync.view.tickettoride.roomData.phaseVersion++; publish(sync);
    await expect(claimed).toHaveCount(Object.keys(view.roomData.claims).length);
    expect(await claimed.evaluateAll(nodes => nodes.every(node => getComputedStyle(node).opacity === '1'))).toBe(true);
    expect(await page.locator('.tr-map-scroll').evaluate(element => ({ x: element.scrollLeft, y: element.scrollTop, width: element.scrollWidth }))).toEqual(camera);
    const current = await rects(page);
    for (const region of ['board', 'actions', 'players'] as const) for (const prop of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(current[region][prop] - baseline[region][prop])).toBeLessThanOrEqual(1);
    expect(commands).toHaveLength(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
    await info.attach('railway-geometry.json', { body: JSON.stringify({ baseline, current, contrast }), contentType: 'application/json' });
  });
}
async function prepare(page: Page, scene: Scene) {
  const initial = frame(scene), view = initial.view.tickettoride;
  let stream: WebSocketRoute;
  const commands: { type: string; commandID: string }[] = [];
  await page.routeWebSocket('**', socket => {
    stream = socket;
    socket.send(JSON.stringify(initial));
    socket.onMessage(message => commands.push(JSON.parse(String(message))));
  });
  await page.route('**/platform/**', route => {
    const path = new URL(route.request().url()).pathname;
    let data: unknown = { completed: true, options: [] };
    if (path.endsWith('/auth/profile')) data = { user_id: view.playerId, display_name: '预览玩家', email: 'preview@gamebus.online', roles: ['player'], avatar: '' };
    if (path.includes('/rooms/')) data = { roomID: initial.roomID, gameType: 'tickettoride', status: 'playing', visibility: 'private', ownerUserID: view.ownerID, ownerPlayerID: view.ownerID, maxPlayers: 5, playerCount: 5, currentMatchID: initial.matchID, currentMatchStatus: 'running', nextRoundNo: 2, metrics: { tickettoride: {} }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), players: Object.values(view.roomData.players) };
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status_code: 0, message: 'ok', data }) });
  });
  await page.goto('/game/tickettoride/match?roomID=' + initial.roomID);
  await expect(page.locator('.tr-map')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return { commands, publish: (value: ReturnType<typeof frame>) => stream.send(JSON.stringify(value)), acknowledge: () => stream.send(JSON.stringify({ ...initial, type: 'COMMAND_RESULT', commandID: commands.at(-1)!.commandID, accepted: true })) };
}
const rects = (page: Page) => page.evaluate(() => {
  const read = (selector: string) => { const r = document.querySelector(selector)!.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
  return { board: read('.tr-map'), actions: read('.tr-main-actions'), players: read('.tr-players') };
});

test.use({ reducedMotion: 'reduce' });
for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  for (const scene of ['initial', 'tickets'] as const) {
    test(`Ticket to Ride ${viewport.width} ${scene}: close, inspect, reopen and keep the same draft`, async ({ page }, info) => {
      const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
      await page.setViewportSize(viewport);
      const { commands, publish, acknowledge } = await prepare(page, scene);
      const baseline = await rects(page), samples: unknown[] = [];
      const stable = async (label: string) => {
        const current = await rects(page); samples.push({ label, ...current });
        for (const region of ['board', 'actions', 'players'] as const) for (const prop of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(current[region][prop] - baseline[region][prop]), `${label} ${region}.${prop}`).toBeLessThanOrEqual(1);
      };
      const confirm = page.getByRole('button', { name: '确认保留车票', exact: true });
      await expect(confirm).toBeDisabled();
      await expect(confirm).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole('button', { name: '查看地图', exact: true })).toBeInViewport({ ratio: 1 });
      const footer = await page.locator('[data-game-dialog-footer]').boundingBox();
      await page.locator('.tr-ticket-options>button').first().click();
      const selectedFooter = await page.locator('[data-game-dialog-footer]').boundingBox();
      for (const prop of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(footer![prop] - selectedFooter![prop])).toBeLessThanOrEqual(1);
      await stable('select one');
      await page.getByRole('button', { name: '查看地图', exact: true }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.locator('.tr-map-city.tr-endpoint')).toHaveCount(2);
      await expect(page.locator('.tr-main-actions button:disabled')).toHaveCount(3);
      expect(commands).toHaveLength(0); await stable('close to inspect');
      const entry = page.getByRole('button', { name: /继续选票，至少保留/ });
      await expect(entry).toBeInViewport({ ratio: 1 });
      const zoom = page.getByRole('button', { name: '放大地图', exact: true });
      if (await zoom.isEnabled()) await zoom.click();
      await page.locator('.tr-map-scroll').evaluate(element => { element.scrollLeft += 20; element.scrollTop += 20; });
      const camera = await page.locator('.tr-map-scroll').evaluate(element => ({ left: element.scrollLeft, top: element.scrollTop, width: element.scrollWidth }));
      const sync = frame(scene, 3); sync.view.tickettoride.roomData.phaseVersion++;
      publish(sync); await expect(page.getByRole('dialog')).toHaveCount(0);
      await entry.click();
      await expect(page.locator('.tr-ticket-options>button').first()).toHaveAttribute('aria-pressed', 'true');
      await stable('reopen after sync');
      await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(entry).toBeFocused();
      expect(await page.locator('.tr-map-scroll').evaluate(element => ({ left: element.scrollLeft, top: element.scrollTop, width: element.scrollWidth }))).toEqual(camera);
      await page.getByRole('button', { name: '玩法速查', exact: true }).click();
      await expect(page.getByRole('dialog', { name: '玩法速查', exact: true })).toBeVisible();
      await page.getByRole('button', { name: '关闭面板', exact: true }).click();
      await stable('rules while selection is closed');
      await entry.click();
      if (scene === 'initial') { await expect(confirm).toBeDisabled(); await page.locator('.tr-ticket-options>button').nth(1).click(); }
      await expect(confirm).toBeEnabled();
      await page.screenshot({ path: info.outputPath('reopened-selection.png') });
      await confirm.click(); await expect(confirm).toBeDisabled(); await stable('submit pending');
      await expect.poll(() => commands.length).toBe(1); expect(commands[0].type).toBe('game_keep_tickets');
      acknowledge(); publish(frame('play', 4));
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await stable('selection completed');
      await page.getByRole('button', { name: /查看我的票夹/ }).click();
      await expect(page.getByRole('dialog', { name: '我的票夹', exact: true })).toBeVisible();
      expect(await page.evaluate(() => ({ x: document.documentElement.scrollWidth - innerWidth, y: document.documentElement.scrollHeight - innerHeight }))).toEqual({ x: 0, y: 0 });
      expect(errors).toEqual([]);
      await info.attach('same-page-geometry.json', { body: JSON.stringify({ baseline, samples }), contentType: 'application/json' });
    });
  }
}
