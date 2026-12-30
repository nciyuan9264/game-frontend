import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { ForSaleRoomView } from '../src/api/generated/game-platform';

type Frame = { schemaVersion: number; type: string; roomID: string; matchID: string; seq: number; view: { forSale: ForSaleRoomView } };
const states: { key: string; view: Frame }[] = JSON.parse(readFileSync(new URL('../src/features/dev-preview/game-ui-states.json', import.meta.url), 'utf8')).forsale;
function frame(key: string, seq = 100): Frame {
  const result = structuredClone(states.find(s => s.key === key)!.view); result.seq = seq;
  const view = result.view.forSale, room = view.roomData;
  if (room.turnDeadline) room.turnDeadline = new Date(Date.now() + 15000).toISOString();
  if (room.transitionDeadline) room.transitionDeadline = new Date(Date.now() + (room.gameStatus === 'sellReveal' ? 10000 : 8000)).toISOString();
  const self = view.playerData[view.playerId]; if (self.actionDeadline) self.actionDeadline = new Date(Date.now() + 60000).toISOString();
  return result;
}
async function prepare(page: Page, initial: Frame) {
  const view = initial.view.forSale;
  let socket: WebSocketRoute; const commands: { type: string; commandID: string; payload: unknown }[] = [];
  await page.routeWebSocket('**', server => { socket = server; server.send(JSON.stringify(initial)); server.onMessage(message => commands.push(JSON.parse(String(message)))); });
  await page.route('**/pam-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    const data = path.endsWith('/auth/profile') ? { user_id: view.playerId, display_name: '测试玩家', email: 'qa@gamebus.online', roles: ['player'] }
      : path.endsWith('/rooms') ? { rooms: [] }
      : path.endsWith('/history/stats') ? { totalGames: 0, wins: 0, winRate: 0, avgScore: 0, gamesByRole: {}, winsByRole: {} }
      : path.includes('/rooms/') ? { roomID: initial.roomID, gameType: 'forsale', status: 'playing', visibility: 'private', ownerUserID: view.ownerID, ownerPlayerID: view.ownerID, maxPlayers: 6, playerCount: view.roomData.playerOrder.length, currentMatchID: initial.matchID, currentMatchStatus: 'running', nextRoundNo: 2, metrics: { forSale: {}, forsale: {} }, players: Object.values(view.roomData.players), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : { completed: true };
    return route.fulfill({ json: { status_code: 0, message: 'ok', data } });
  });
  await page.goto('/game/forsale/match?roomID=' + initial.roomID);
  await expect(page.locator('[data-fs-board]')).toBeVisible(); await page.evaluate(() => document.fonts.ready);
  return { commands, send: (next: Frame) => socket.send(JSON.stringify(next)) };
}
const geometry = (page: Page) => page.evaluate(() => {
  const rect = (selector: string) => { const element = document.querySelector(selector) ?? document.querySelector('[data-game-primary-action]')!; const box = element.getBoundingClientRect(); return { x: box.x, y: box.y, width: box.width, height: box.height }; };
  return { board: rect('[data-game-board-area]'), detail: rect('[data-game-board-actions]'), primary: rect('[data-game-match-actions]') }; // Mobile primary is in the shared viewport slot.
});

test('For Sale A: classic table colors cover the game and its dialogs while public pages keep their theme', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await prepare(page, frame('auction'));
  await expect(page.locator('[data-game-match-viewport]')).toHaveCSS('background-color', 'rgb(245, 241, 231)');
  await expect(page.getByRole('button', { name: '出价 1 枚', exact: true })).toHaveCSS('background-color', 'rgb(223, 173, 101)');
  await page.getByRole('button', { name: /查看我的房产与支票/ }).click();
  await expect(page.getByRole('dialog')).toHaveCSS('color', 'rgb(40, 73, 62)');
  await page.getByRole('button', { name: '回到牌桌', exact: true }).click();
  await page.goto('/game/forsale');
  await expect(page.getByRole('button', { name: '创建房间', exact: true })).toBeVisible();
  await expect(page.locator('.forsale-root').first()).toHaveCSS('background-color', 'rgb(247, 244, 236)');
});

for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 390, height: 641 }, { width: 390, height: 640 }, { width: 390, height: 760 }, { width: 390, height: 761 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }, { width: 2560, height: 1440 }]) {
  test(`For Sale A ${viewport.width}x${viewport.height}: one stable board and action budget across phases`, async ({ page }, info) => {
    await page.setViewportSize(viewport); await page.emulateMedia({ reducedMotion: 'reduce' });
    const controller = await prepare(page, frame('auction'));
    const before = await geometry(page), samples: unknown[] = [];
    await page.screenshot({ path: info.outputPath('scheme-a-auction.png') });
    for (const [index, phase] of ['auction', 'buyResult', 'bridge', 'sellSelect', 'sellReveal'].entries()) {
      controller.send(frame(phase, 101 + index));
      await expect(page.getByRole('button', { name: /查看我的房产与支票/ })).toBeInViewport({ ratio: 1 });
      const after = await geometry(page); samples.push({ phase, ...after });
      for (const region of ['board', 'detail', 'primary'] as const) for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(after[region][key] - before[region][key]), phase + ' ' + region + '.' + key).toBeLessThanOrEqual(1);
      for (const button of await page.locator(viewport.width < 768 ? '[data-game-match-actions]' : '[data-game-primary-action]').getByRole('button').all()) { await expect(button).toBeInViewport({ ratio: 1 }); expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44); }
      expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    }
    expect(controller.commands).toHaveLength(0); if (viewport.width < 768) expect((await page.locator('[data-fs-hero]').boundingBox())!.height).toBeGreaterThanOrEqual(84);
    await info.attach('same-page-geometry.json', { body: JSON.stringify({ before, samples }), contentType: 'application/json' });
    await page.screenshot({ path: info.outputPath('scheme-a-reveal.png') });
  });
}

test('For Sale A: bid confirmation changes the real balance, emits particles and never replays old effects', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'no-preference' });
  const initial = frame('auction'), id = initial.view.forSale.playerId, controller = await prepare(page, initial);
  await page.getByRole('button', { name: '增加出价' }).click(); await page.getByRole('button', { name: '增加出价' }).click();
  await expect(page.getByLabel('总出价金币')).toHaveText('3');
  await page.getByRole('button', { name: '出价 3 枚', exact: true }).click();
  await expect.poll(() => controller.commands.length).toBe(1); expect(JSON.stringify(controller.commands[0])).toContain('"amount":3');
  const next = structuredClone(initial); next.seq++;
  next.view.forSale.playerData[id].coins = 11; next.view.forSale.playerData[id].bid = 3;
  next.view.forSale.roomData.highestBid = 3; next.view.forSale.roomData.currentPlayer = next.view.forSale.roomData.playerOrder[1];
  next.view.forSale.roomData.actionLog = [{ id: 1, round: 1, phase: 'auction', kind: 'bid', playerID: id, source: 'human', amount: 3 }];
  await page.bringToFront(); controller.send(next);
  await expect(page.locator('[data-fs-wallet] b')).toHaveText('11');
  await expect.poll(async () => Number(await page.locator('[data-fs-particles]').getAttribute('data-particles'))).toBeGreaterThan(0);
  expect(await page.locator('[data-fs-particles]').evaluate(canvas => { const c = canvas as HTMLCanvasElement; const bytes = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; return bytes.some((value, index) => index % 4 === 3 && value > 0); })).toBe(true);
  await page.screenshot({ path: info.outputPath('confirmed-bid-particles.png') });
  await expect.poll(async () => Number(await page.locator('[data-fs-particles]').getAttribute('data-particles')), { timeout: 10000 }).toBe(0);
  next.seq++; controller.send(next); await page.waitForTimeout(150);
  await expect(page.locator('[data-fs-particles]')).toHaveAttribute('data-particles', '0');
});

test('For Sale A: preview is read-only and a pending pass cannot close a newer asset dialog', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const initial = frame('auction'), id = initial.view.forSale.playerId;
  initial.view.forSale.playerData[id].bid = 3; initial.view.forSale.playerData[id].coins = 11;
  initial.view.forSale.roomData.highestBid = 5;
  const controller = await prepare(page, initial);
  const value = initial.view.forSale.roomData.propertyMarket[0];
  await page.getByRole('button', { name: new RegExp(`预览${value}号房产`) }).click({position:{x:12,y:18}});
  expect(controller.commands).toHaveLength(0);
  await page.getByRole('button', { name: '退出本轮', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('退回钱包')).toBeVisible();
  await expect(dialog.getByText('2 枚', { exact: true })).toBeVisible();
  await expect(dialog.getByText('1 枚', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: '确认退出本轮', exact: true }).click();
  await expect.poll(() => controller.commands.length).toBe(1); expect(controller.commands[0].type).toBe('game_pass');
  await dialog.getByRole('button', { name: '关闭面板', exact: true }).click();
  await page.getByRole('button', { name: /查看我的房产与支票/ }).click();
  const next = structuredClone(initial); next.seq++;
  const view = next.view.forSale; view.playerData[id] = { ...view.playerData[id], passed: true, wonProperty: value, roundCost: 1, coins: 13, propertyCount: 1, properties: [value] };
  view.roomData.propertyMarket = view.roomData.propertyMarket.slice(1); view.roomData.currentPlayer = view.roomData.playerOrder[1];
  view.roomData.actionLog = [{ id: 1, kind: 'pass', round: 1, phase: 'auction', playerID: id, source: 'human', property: value, paid: 1 }];
  controller.send(next);
  await expect(page.getByRole('dialog', { name: '我的房产与支票', exact: true })).toBeVisible();
  await expect(page.locator('[data-fs-wallet] b')).toHaveText('13');
});

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
test(`For Sale A ${viewport.width}x${viewport.height}: sale cards remain opaque while pending and locked`, async ({ page }, info) => {
  await page.setViewportSize(viewport);
  const initial = frame('sellSelect'), id = initial.view.forSale.playerId, value = Math.max(...initial.view.forSale.playerData[id].properties!);
  const controller = await prepare(page, initial);
  const before = await geometry(page);
  const card = page.getByRole('button', { name: `选择${value}号房产`, exact: true });
  await page.getByRole('button', { name: `选择${value}号房产`, exact: true }).click({position:{x:12,y:18}});
  await expect(card).toHaveCSS('opacity', '1');
  await expect(page.locator('[data-fs-board]').getByText('已选待售', { exact: true })).toBeVisible();
  await expect(page.locator('[data-fs-board]').getByText('本轮最高', { exact: true })).toHaveCount(0);
  expect(controller.commands).toHaveLength(0);
  const concurrent = structuredClone(initial); concurrent.seq++;
  const peer = concurrent.view.forSale.roomData.playerOrder[1];
  concurrent.view.forSale.playerData[peer].locked = true;
  concurrent.view.forSale.roomData.lockedCount = 1;
  concurrent.view.forSale.roomData.actionLog = [{ id: 65, kind: 'lockSale', round: 1, phase: 'sellSelect', playerID: peer, source: 'ai' }];
  controller.send(concurrent);
  await expect(page.getByRole('button', { name: `选择${value}号房产`, exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '锁定这张房产', exact: true }).click();
  await expect.poll(() => controller.commands.length).toBe(1); expect(controller.commands[0].type).toBe('game_lock_sale');
  await expect(card).toBeDisabled();
  await expect(card).toHaveCSS('opacity', '1');
  const locked = structuredClone(concurrent); locked.seq++; locked.view.forSale.playerData[id].locked = true; locked.view.forSale.playerData[id].lockedProperty = value; locked.view.forSale.roomData.lockedCount = 2;
  controller.send(locked);
  await expect(page.getByRole('button', { name: `选择${value}号房产`, exact: true })).toBeDisabled();
  await expect(card).toHaveCSS('opacity', '1');
  await expect(card).toHaveCSS('background-color', 'rgb(251, 245, 230)');
  await expect(page.getByText(`你已锁定 ${value} 号房产`, { exact: true })).toBeVisible();
  const after = await geometry(page);
  for (const region of ['board', 'detail', 'primary'] as const) for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(after[region][key] - before[region][key])).toBeLessThanOrEqual(1);
  await page.screenshot({ path: info.outputPath('opaque-locked-sale.png') });
});
}

test('For Sale A: the final authoritative lock reveals real cheques without changing coins', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ reducedMotion: 'no-preference' });
  const initial = frame('sellSelect'), reveal = frame('sellReveal', 101), id = initial.view.forSale.playerId;
  const lastLock = reveal.view.forSale.roomData.actionLog.filter(a => a.kind === 'lockSale').at(-1)!;
  initial.view.forSale.roomData.actionLog = reveal.view.forSale.roomData.actionLog.filter(a => a.id < lastLock.id);
  initial.view.forSale.roomData.lockedCount = initial.view.forSale.roomData.playerOrder.length - 1;
  const myTrade = reveal.view.forSale.roomData.sales.at(-1)!.trades.find(t => t.playerID === id)!;
  for (const player of initial.view.forSale.roomData.playerOrder) initial.view.forSale.playerData[player].locked = player !== lastLock.playerID;
  initial.view.forSale.playerData[id].lockedProperty = myTrade.property;
  const controller = await prepare(page, initial);
  await page.locator('[data-fs-hero]').evaluate(element => {
    const state = { stages: [] as string[] }; (window as unknown as { forSaleStages: typeof state }).forSaleStages = state;
    const observer = new MutationObserver(() => state.stages.push(element.getAttribute('data-reveal-stage')!));
    observer.observe(element, { attributes: true, attributeFilter: ['data-reveal-stage'] });
  });
  await page.bringToFront(); controller.send(reveal);
  await expect.poll(() => page.evaluate(() => (window as unknown as { forSaleStages: { stages: string[] } }).forSaleStages.stages)).toContain('sealed');
  await expect(page.getByLabel('本轮出售结果')).toBeVisible();
  await expect(page.getByLabel('本轮出售结果').getByText(`$${(myTrade.amount * 1000).toLocaleString('en-US')}`, { exact: true })).toBeVisible();
  await expect(page.locator('[data-fs-wallet] b')).toHaveText(String(initial.view.forSale.playerData[id].coins));
  expect(reveal.view.forSale.playerData[id].coins).toBe(initial.view.forSale.playerData[id].coins);
  await expect.poll(async () => Number(await page.locator('[data-fs-particles]').getAttribute('data-particles'))).toBeGreaterThan(0);
  expect(controller.commands).toHaveLength(0);
  await page.screenshot({ path: info.outputPath('private-sale-reveal.png') });
});

for (const viewport of [{ width: 320, height: 568 }, { width: 320, height: 844 }, { width: 360, height: 800 }, { width: 390, height: 844 }]) {
  test(`For Sale A ${viewport.width}x${viewport.height}: all six ranks remain exposed and selectable`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const initial = frame('auction'), controller = await prepare(page, initial);
    const before = await geometry(page);
    for (const value of initial.view.forSale.roomData.propertyMarket) {
      const card = page.locator(`[data-fs-property="${value}"]`);
      await expect(card).toBeInViewport({ ratio: 1 });
      // The 44px-wide touch area must belong to this card, including its exposed edge.
      expect(await card.evaluate(element => {
        const rect = element.getBoundingClientRect();
        return document.elementFromPoint(rect.left + 43.9, rect.top + 18)?.closest('[data-fs-property]')?.getAttribute('data-fs-property');
      })).toBe(String(value));
      // Click the exposed rank, as a touch user does with overlapping cards.
      await card.click({ position: { x: 12, y: 18 } });
      await expect(card).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('[data-fs-board] > header')).toContainText(`${value} 号`);
    }
    expect(await geometry(page)).toEqual(before);
    expect(controller.commands).toHaveLength(0);
  });
}

test('For Sale A: a three-player ten-property hand fits the short table and supports cancelling a draft', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const initial = frame('sellSelect'), view = initial.view.forSale, self = view.playerData[view.playerId];
  view.roomData.playerOrder = view.roomData.playerOrder.slice(0, 3);
  view.roomData.totalRounds = 10;
  self.properties = Array.from({ length: 10 }, (_, index) => index + 1);
  self.propertyCount = 10; self.locked = false; self.lockedProperty = undefined;
  const controller = await prepare(page, initial), before = await geometry(page);
  const bounds = (await page.locator('[data-fs-table]').boundingBox())!;
  for (const value of self.properties) {
    const card = page.locator(`[data-fs-property="${value}"]`), box = (await card.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.y).toBeGreaterThanOrEqual(bounds.y); expect(box.y + box.height).toBeLessThanOrEqual(bounds.y + bounds.height);
    await card.click(); await expect(card).toHaveAttribute('aria-pressed', 'true');
  }
  await page.screenshot({ path: info.outputPath('scheme-a-ten-properties.png') });
  await page.locator('[data-fs-property="10"]').click();
  await expect(page.getByRole('button', { name: '锁定这张房产', exact: true })).toBeDisabled();
  expect(await geometry(page)).toEqual(before); expect(controller.commands).toHaveLength(0);
});
