import { expect, test, type Page } from '@playwright/test';

const games = ['acquire', 'azul', 'catan', 'tickettoride', 'sevenwonders', 'yahtzee', 'carcassonne'];
const sizes = [[1440, 900], [1024, 768], [390, 844], [360, 800], [320, 568]];
const prefixes: Record<string, string> = { azul: 'az', catan: 'ct', tickettoride: 'tr', sevenwonders: 'sw', yahtzee: 'yz', carcassonne: 'cc' };
test.describe.configure({ mode: 'parallel' });

function cards(page: Page, game: string, width: number) {
  if (width < 768) return page.locator('[data-game-mobile-room-card]');
  return game === 'acquire' ? page.locator('[data-game-mobile-room-card]') : page.locator(`.${prefixes[game]}-room-card`);
}

for (const game of games) for (const [width, height] of sizes) {
  test(`${game} ${width}: search and lookup inputs have one border and working filters`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/__dev/game?game=${game}&scene=lobby&controls=0`);
    const search = page.getByLabel('搜索房间号或房主');
    await expect(search).toBeVisible();
    for (const input of [search, page.getByLabel('查找房间号')]) {
      expect(await input.evaluate(node => getComputedStyle(node).borderTopWidth)).toBe('0px');
      expect(await input.evaluate(node => getComputedStyle(node).borderRadius)).toBe('0px');
    }
    const join = page.locator('[data-game-lobby-join]');
    expect(await join.locator('h3').evaluate(node => getComputedStyle(node).fontSize)).toBe('13px');
    expect(await join.locator('p').evaluate(node => getComputedStyle(node).marginBottom)).toBe('12px');
    const box = await page.locator('[data-game-lobby-search]').boundingBox();
    expect(box!.height).toBe(width < 768 ? 40 : 36);
    await expect(cards(page, game, width)).toHaveCount(3);
    await search.fill('远山');
    await expect(cards(page, game, width)).toHaveCount(2);
    await page.getByRole('button', { name: '清除搜索', exact: true }).click();
    await expect(search).toHaveValue('');
    await expect(cards(page, game, width)).toHaveCount(3);
    await search.fill(`  preview-${game}  `);
    await expect(cards(page, game, width)).toHaveCount(1);
    await page.getByRole('tab', { name: '对局中', exact: true }).click();
    await expect(cards(page, game, width)).toHaveCount(0);
    await page.getByRole('button', { name: '清除筛选', exact: true }).click();
    await expect(search).toHaveValue('');
    await expect(cards(page, game, width)).toHaveCount(3);
    await join.getByLabel('查找房间号').fill('   ');
    await expect(join.getByRole('button', { name: '查找房间', exact: true })).toBeDisabled();
  });

  test(`${game} ${width}: guide advances chapters and opens creation on the last step`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/__dev/game?game=${game}&scene=guide&controls=0`);
    const tabs = page.getByRole('tab');
    await expect(tabs.first()).toBeVisible();
    const count = await tabs.count();
    expect(count).toBeGreaterThan(1);
    const actions = page.locator('[data-game-guide-actions]');
    const next = actions.getByRole('button', { name: '下一步', exact: true });
    if (width >= 768) await next.scrollIntoViewIfNeeded();
    await expect(next).toBeInViewport();
    await expect(page.locator('[data-game-guide-hint]')).toBeInViewport();
    const official = actions.getByRole('link').first();
    if (await official.count()) {
      expect(await official.evaluate(node => getComputedStyle(node).alignItems)).toBe('center');
      expect(await official.evaluate(node => getComputedStyle(node).justifyContent)).toBe('center');
      expect(await official.evaluate(node => getComputedStyle(node).borderTopStyle)).toBe('solid');
      await expect(official).toHaveAttribute('target', '_blank');
      await expect(official).toBeInViewport();
    }
    for (let index = 1; index < count; index++) {
      await next.click();
      await expect(tabs.nth(index)).toHaveAttribute('aria-selected', 'true');
    }
    const create = actions.getByRole('button', { name: '创建房间', exact: true });
    if (width >= 768) await create.scrollIntoViewIfNeeded();
    await expect(create).toBeInViewport();
    await create.click();
    await expect(page).toHaveURL(new RegExp(`/game/${game}\\?create=1$`));
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('button', { name: /创建并入座/, exact: false })).toBeInViewport();
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

async function installLookupApi(page: Page, game: string) {
  const lookedUp: string[] = [];
  await page.routeWebSocket('**', socket => socket.close());
  await page.route('**/platform/**', async route => {
    const url = new URL(route.request().url()), path = url.pathname.replace('/pam-api', '');
    let data: unknown = {};
    if (path.endsWith('/auth/profile')) data = { user_id: 'tester', display_name: '测试玩家', email: 'qa@gamebus.invalid', avatar: '', roles: ['player'] };
    else if (path.endsWith('/auth/acquisition-survey')) data = { completed: true, options: [] };
    else if (path.endsWith('/history/stats')) data = { totalGames: 0, wins: 0, winRate: 0, avgScore: 0, gamesByRole: {}, winsByRole: {} };
    else if (path === '/platform/rooms') data = { rooms: [] };
    else if (path.startsWith('/platform/rooms/')) {
      const code = decodeURIComponent(path.split('/').at(-1)!); lookedUp.push(code);
      if (code === 'ROOM-MISSING') { await route.fulfill({ status: 404, json: { status_code: 404, message: '房间不存在' } }); return; }
      if (code === 'ROOM-SLOW') await new Promise(resolve => setTimeout(resolve, 650));
      const maxPlayers = game === 'catan' ? 3 : 2;
      const member = code.startsWith('ROOM-MEMBER');
      const status = code === 'ROOM-PLAY' || code === 'ROOM-MEMBER-PLAY' ? 'playing' : 'match';
      const players = Array.from({ length: code === 'ROOM-FULL' ? maxPlayers : member ? 2 : 1 }, (_, seatIndex) => ({ userID: member && seatIndex === 1 ? 'tester' : `friend-${seatIndex}`, playerID: `player-${seatIndex}`, displayName: seatIndex ? '同桌玩家' : '朋友房主', avatar: '', seatIndex, online: true, ai: false, ready: true }));
      data = { roomID: code, gameType: game, status, visibility: 'private', ownerUserID: 'friend-0', ownerPlayerID: 'player-0', maxPlayers, playerCount: players.length,
        currentMatchID: code + '-r1', currentMatchStatus: status === 'match' ? 'preparing' : 'playing', nextRoundNo: 1, createdAt: '2026-12-24T12:00:00Z', updatedAt: '2026-12-24T12:00:00Z', players, metrics: {} };
    }
    await route.fulfill({ json: { status_code: 200, message: 'ok', data } }).catch(() => undefined);
  });
  return lookedUp;
}

for (const game of games) for (const [width, height] of [[1440, 900], [390, 844], [320, 568]]) {
  test(`${game} ${width}: room lookup retries, guards entry and cancels pending reads`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const lookedUp = await installLookupApi(page, game);
    await page.goto(`/game/${game}`);
    const join = page.locator('[data-game-lobby-join]');
    await join.getByLabel('查找房间号').fill(' ROOM-MISSING ');
    await join.getByLabel('查找房间号').press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('alert')).toContainText('房间不存在');
    expect(lookedUp.filter(code => code === 'ROOM-MISSING')).toHaveLength(1);
    for (const [code, label, allowed] of [['ROOM-OPEN', '加入房间', true], ['ROOM-FULL', '房间已满', false], ['ROOM-PLAY', '已开局', false], ['ROOM-MEMBER-PREP', '返回房间', true], ['ROOM-MEMBER-PLAY', '进入对局', true]] as const) {
      await dialog.getByLabel('房间号', { exact: true }).fill(code);
      await dialog.getByRole('button', { name: '查找房间', exact: true }).click();
      const result = dialog.locator('[data-game-room-lookup-result]');
      await expect(result).toContainText(code);
      await expect(result).toContainText('朋友房主');
      await expect(result).toContainText('私密房间');
      const action = dialog.getByRole('button', { name: label, exact: true });
      if (allowed) await expect(action).toBeEnabled(); else await expect(action).toBeDisabled();
      await expect(action).toBeInViewport();
      await expect(result).toBeInViewport();
    }
    await dialog.getByRole('button', { name: '取消', exact: true }).click();
    await join.getByLabel('查找房间号').fill('ROOM-SLOW');
    await join.getByRole('button', { name: '查找房间', exact: true }).click();
    await expect(dialog.getByRole('status')).toContainText('正在查找');
    await dialog.getByRole('button', { name: '取消', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await join.getByLabel('查找房间号').fill('ROOM-OPEN');
    await join.getByRole('button', { name: '查找房间', exact: true }).click();
    await expect(dialog.locator('[data-game-room-lookup-result]')).toContainText('ROOM-OPEN');
    await dialog.getByRole('button', { name: '加入房间', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/game/${game}/match\\?roomID=ROOM-OPEN$`));
  });
}
