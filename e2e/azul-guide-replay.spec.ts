import { expect, test, type Page } from '@playwright/test';

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Azul public tutorial advances chapters without leaving at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/__dev/game?game=azul&scene=guide&controls=0');
    await expect(page.getByRole('heading', { name: '拿整组，放一行。', exact: true })).toBeVisible();
    await expect(page.getByText('合法操作与最终计分由服务端处理。', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: '官方规则', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '去工坊试一手', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: '下一步', exact: true }).click();
    await expect(page.getByRole('tab', { name: '花纹行', exact: true })).toHaveAttribute('aria-selected', 'true');
    if (viewport.width < 768) expect(await page.locator('[data-game-mobile-scroll-owner="guide"]').evaluate(element => element.scrollTop)).toBe(0);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath(`guide-${viewport.width}.png`) });
    await page.getByRole('button', { name: '下一步', exact: true }).click();
    await expect(page.getByRole('tab', { name: '铺墙', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: '下一步', exact: true }).click();
    await expect(page.getByRole('tab', { name: '终局', exact: true })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: '重新学习', exact: true }).click();
    await expect(page.getByRole('tab', { name: '拿砖', exact: true })).toHaveAttribute('aria-selected', 'true');
    expect(page.url()).toContain('/game/azul/guide');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

async function mockReplay(page: Page) {
  const players = {
    me: { userID: 'me', playerID: 'me', displayName: '工匠甲', online: true, ready: true, ai: false, seatIndex: 0 },
    rival: { userID: 'rival', playerID: 'rival', displayName: '工匠乙', online: true, ready: true, ai: false, seatIndex: 1 },
  };
  const board = (score: number) => ({ score, lines: Array.from({ length: 5 }, () => ({ color: -1, count: 0 })), wall: Array.from({ length: 5 }, () => Array(5).fill(false)), floor: [] });
  const frames = [-1, 0].map(seq => ({ azul: { seq, totalEvents: 1, roomID: 'REPLAY-AZUL', playersData: { me: board(30), rival: board(24) }, roomData: { gameStatus: 'drafting', currentPlayer: 'me', nextStarter: 'me', round: 3, playerOrder: ['me', 'rival'], players, factories: [[0, 0, 1, 2], [0, 2, 3, 4], [1, 1, 3, 4], [0, 1, 4, 4], [2, 2, 3, 3]], center: [], firstAvailable: true, bagCount: 80, roundResults: {}, legalMoves: [], activityLog: [] } } }));
  await page.route('**/pam-api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/profile')) return route.fulfill({ json: { status_code: 0, message: 'ok', data: { user_id: 'me', display_name: '工匠甲', email: '', avatar: '', roles: ['player'] } } });
    if (path.endsWith('/snapshots')) return route.fulfill({ json: { status_code: 0, message: 'ok', data: { snapshots: frames, totalEvents: 1, totalSnapshots: 2, page: { offset: 0, limit: 20, nextOffset: 2, hasMore: false } } } });
    return route.fulfill({ json: { status_code: 0, message: 'ok', data: { game: { id: 101, gameType: 'azul', roomID: 'REPLAY-AZUL', status: 'end', totalActions: 1 }, players: [{ ...players.me, isAI: false }, { ...players.rival, isAI: false }], events: [] } } });
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Azul replay player selector uses the theme and supports keyboard at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await mockReplay(page);
    await page.goto('/game/azul/replay/101');
    const selector = page.getByRole('combobox', { name: '查看工匠', exact: true });
    await expect(selector).toHaveText('工匠甲');
    await expect(page.locator('.az-replay-info select')).toHaveCount(0);
    await selector.click();
    const menu = page.getByRole('listbox', { name: '查看工匠选项', exact: true });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('option', { name: '工匠甲' })).toHaveAttribute('aria-selected', 'true');
    expect(await menu.evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgb(24, 59, 105)');
    const menuBox = await menu.boundingBox();
    expect(menuBox?.x).toBeGreaterThanOrEqual(0);
    expect((menuBox?.x ?? 0) + (menuBox?.width ?? 0)).toBeLessThanOrEqual(viewport.width);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath(`replay-select-${viewport.width}.png`) });
    await menu.getByRole('option', { name: '工匠乙' }).click();
    await expect(selector).toHaveText('工匠乙');
    await expect(page.getByRole('heading', { name: '工匠乙的作品', exact: true })).toBeVisible();
    await selector.press('ArrowDown');
    await selector.press('ArrowDown');
    await selector.press('Enter');
    await expect(selector).toHaveText('工匠甲');
    await expect(page.getByRole('heading', { name: '工匠甲的作品', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '下一手', exact: true }).click();
    await expect(page.locator('[data-game-replay-controls]')).toContainText('2 / 2');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

test('Azul fullscreen loading uses its light theme text without a theme ancestor', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let release!: () => void;
  const hold = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/pam-api/**', async route => { await hold; try { await route.abort(); } catch { /* Page may already be closing. */ } });
  try {
    await page.goto('/game/azul/match?roomID=LOADING-AZUL');
    const loading = page.locator('[data-game-loading="azul"]');
    await expect(loading).toBeVisible();
    expect(await loading.evaluate(element => element.closest('.azul-root'))).toBeNull();
    const colors = await loading.locator('h2, p').evaluateAll(elements => elements.map(element => getComputedStyle(element).color));
    expect(colors).toEqual(['rgb(255, 243, 220)', 'rgb(255, 243, 220)']);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: test.info().outputPath('loading-390.png') });
  } finally { release(); }
});
