import { expect, test, type WebSocketRoute } from '@playwright/test';
import { mockPublicData } from './helpers/warchest-public';

test.describe.configure({ mode: 'parallel' });

for (const [width, height] of [[320, 568], [390, 844], [767, 760], [1440, 900]]) {
  test(`army scroll reaches the last troop with a fixed frame ${width}x${height}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await mockPublicData(page);
    await page.goto('/game/warchest/army');
    const army = page.locator('.army-page');
    await expect(page.locator('.library-card')).toHaveCount(16);
    await page.evaluate(() => document.fonts.ready);
    const header = page.locator('[data-game-shell-header]');
    const nav = page.locator('[data-game-shell-mobile-navigation]');
    const before = { header: await header.boundingBox(), nav: await nav.boundingBox() };
    await army.hover();
    await page.mouse.wheel(0, 600);
    await expect.poll(() => army.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
    expect(await header.boundingBox()).toEqual(before.header);
    expect(await nav.boundingBox()).toEqual(before.nav);
    const documentScroll = await page.evaluate(() => ({
      body: document.scrollingElement?.scrollTop ?? 0,
      frame: document.querySelector('[data-game-shell-content]')?.scrollTop ?? 0,
      overflow: document.documentElement.scrollWidth - innerWidth,
    }));
    expect(documentScroll).toEqual({ body: 0, frame: 0, overflow: 0 });
    await army.locator('.demo-note').scrollIntoViewIfNeeded();
    await expect(army.locator('.demo-note')).toBeInViewport();
    const bottom = (await army.boundingBox())!;
    if (width < 768) expect(bottom.y + bottom.height).toBeLessThanOrEqual(before.nav!.y + 1);
    await army.evaluate(element => { element.scrollTop = 0; });
    await page.getByRole('button', { name: '远程', exact: true }).click();
    await expect(page.locator('.library-card')).toHaveCount(2);
    await page.getByRole('button', { name: '全部兵种', exact: true }).click();
    await page.getByRole('textbox', { name: '搜索兵种' }).fill('长枪');
    await expect(page.locator('.library-card')).toHaveCount(1);
    await page.getByRole('textbox', { name: '搜索兵种' }).clear();
    await expect(page.locator('.library-card')).toHaveCount(16);
    await page.screenshot({ path: info.outputPath('army-scroll.png') });
  });

  test(`draft waiting and current player text stays readable ${width}x${height}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await mockPublicData(page);
    const roomID = 'warchest_readable';
    const human = { userID: '110', playerID: '110', displayName: 'N次元', seatIndex: 0, ready: true, online: true, ai: false, avatar: '' };
    const ai = { playerID: 'ai_2', displayName: '渡鸦', seatIndex: 1, ready: true, online: true, ai: true, avatar: '' };
    const pool = ['pike', 'berserker', 'lancer', 'cavalry', 'scout', 'archer', 'ensign', 'marshall'];
    const snapshot = {
      schemaVersion: 2, type: 'MATCH_SYNC', roomID, matchID: roomID + '-r1', seq: 4,
      ownerID: human.playerID, status: 'match', playerID: human.playerID, visibility: 'private', maxPlayers: 2,
      players: { [human.playerID]: human, [ai.playerID]: ai }, playerOrder: [human.playerID, ai.playerID],
      setup: { warchest: { mode: 'draft', sides: { [human.playerID]: 'oak', [ai.playerID]: 'falcon' }, rosters: {}, complete: false,
        draft: { pool, availableUnits: pool, pickedUnits: [], rosters: {}, firstPickerID: ai.playerID, currentPickerID: ai.playerID,
          currentPickCount: 1, completedPickCount: 0, complete: false, turnDeadline: new Date(Date.now() + 90_000).toISOString() } } },
    };
    await page.route(`**/pam-api/platform/rooms/${roomID}?**`, route => route.fulfill({ json: { status_code: 0, data: {
      roomID, gameType: 'warchest', status: 'match', visibility: 'private', ownerUserID: human.userID, ownerPlayerID: human.playerID,
      maxPlayers: 2, playerCount: 2, currentMatchID: snapshot.matchID, currentMatchStatus: 'preparing', nextRoundNo: 1,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), players: [human, ai], turnTimeoutSeconds: 90,
      metrics: { warchest: { maxControlledLocations: 0, progressCurrent: 0, progressTotal: 6 } },
    } } }));
    let socket: WebSocketRoute | undefined;
    await page.routeWebSocket('**/ws?**', route => { socket = route; route.send(JSON.stringify(snapshot)); });
    await page.goto('/game/warchest/match?roomID=' + roomID);
    const status = page.locator('.draft-status');
    await expect(status).toContainText('轮到 渡鸦');
    await status.scrollIntoViewIfNeeded();
    const colors = () => status.evaluate(element => {
      const rgb = (value: string) => value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const luminance = (value: string) => rgb(value).map(n => { const s = n / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }).reduce((sum, n, i) => sum + n * [.2126, .7152, .0722][i], 0);
      const contrast = (text: Element, surface: Element) => { const a = luminance(getComputedStyle(text).color), b = luminance(getComputedStyle(surface).backgroundColor); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
      const row = document.querySelector('.roster-pool button')!;
      return { title: contrast(element.querySelector('b')!, element), progress: contrast(element.querySelector('small')!, element),
        troop: contrast(row.querySelector('b')!, row), availability: contrast(row.querySelector('small')!, row), opacity: getComputedStyle(row).opacity };
    });
    for (const value of Object.entries(await colors()).filter(([key]) => key !== 'opacity')) expect(value[1], value[0]).toBeGreaterThanOrEqual(4.5);
    expect((await colors()).opacity).toBe('1');
    await expect(page.locator('.roster-pool button').first()).toBeDisabled();
    snapshot.seq++;
    snapshot.setup.warchest.draft.currentPickerID = human.playerID;
    socket!.send(JSON.stringify(snapshot));
    await expect(status).toContainText('轮到 N次元');
    await expect(page.locator('.roster-pool button').first()).toBeEnabled();
    for (const value of Object.entries(await colors()).filter(([key]) => key !== 'opacity')) expect(value[1], value[0]).toBeGreaterThanOrEqual(4.5);
    await page.screenshot({ path: info.outputPath('draft-colors.png') });
  });
}
