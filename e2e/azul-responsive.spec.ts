import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 360, height: 800 }, { width: 320, height: 568 }]) {
  test(`Azul instructions, timer, teaching and central reselect at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const packet = JSON.parse(readFileSync(new URL('./fixtures/azul-motion.json', import.meta.url), 'utf8'))['4_before_settlement'];
    packet.view.azul.roomData.turnDeadline = new Date(Date.now() + 60000).toISOString();
    await page.addInitScript(() => localStorage.setItem('azul-auto-observe', '0'));
    await page.route('**/pam-api/**', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: route.request().url().includes('/auth/profile')
      ? { user_id: packet.view.azul.playerId, display_name: '你', roles: ['player'] }
      : { roomID: packet.roomID, gameType: 'azul', status: 'playing', currentMatchID: packet.matchID, players: Object.values(packet.view.azul.roomData.players), metrics: {} } } }));
    await page.routeWebSocket(() => true, ws => { ws.send(JSON.stringify(packet)); ws.onMessage(() => {
      packet.seq++; packet.view.azul.roomData.currentPlayer = 'preview-rival'; packet.view.azul.roomData.legalMoves = [];
      ws.send(JSON.stringify(packet));
    }); });
    await page.goto('/game/azul/match?roomID=' + packet.roomID);
    const heading = page.locator('[data-game-match-topbar]');
    const countdown = heading.getByRole('timer');
    await expect(countdown).toHaveText(/\d+:\d{2}/);
    await page.evaluate(() => document.fonts.ready);
    const first = await countdown.textContent();
    await expect.poll(async () => countdown.textContent()).not.toBe(first);
    await expect(heading).not.toContainText('轮到你');
    const action = page.locator('[data-game-board-actions]');
    await expect(action.getByRole('button', { name: '先选择一组花砖', exact: true })).toBeDisabled();
    await page.screenshot({ path: test.info().outputPath(`source-${viewport.width}.png`) });
    await heading.getByRole('button', { name: /玩法说明|规则/, exact: true }).click();
    const help = page.getByRole('dialog', { name: '对局玩法' });
    await expect(help.getByRole('tab', { name: '拿砖' })).toHaveAttribute('aria-selected', 'true');
    await expect(help.getByRole('heading', { name: '拿走全部同色花砖' })).toBeVisible();
    await expect(help.getByRole('listitem')).toHaveCount(3);
    expect(await help.locator('.az-help-chapter').evaluate(element => getComputedStyle(element).gap)).toBe('12px');
    expect(await help.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: test.info().outputPath(`help-${viewport.width}.png`) });
    await help.getByRole('button', { name: '下一步', exact: true }).click();
    await expect(help.getByRole('heading', { name: '只放进一条花纹行' })).toBeVisible();
    await help.getByRole('tab', { name: '铺墙', exact: true }).click();
    await page.screenshot({ path: test.info().outputPath(`help-scoring-${viewport.width}.png`) });
    await help.getByRole('tab', { name: '终局', exact: true }).click();
    await help.getByRole('button', { name: '回到对局', exact: true }).click();
    await expect(help).toHaveCount(0);
    await page.getByRole('button', { name: '查看中央区', exact: true }).click();
    await page.getByRole('button', { name: '中央区 拿红砖', exact: true }).click();
    await page.getByRole('button', { name: '放入第 4 行', exact: true }).click();
    await expect(action.getByRole('button', { name: '确认拿砖 · 第 4 行' })).toBeEnabled();
    const reselect = page.getByRole('button', { name: '重选花砖', exact: true });
    expect((await reselect.boundingBox())?.height).toBeGreaterThanOrEqual(36);
    await page.screenshot({ path: test.info().outputPath(`central-selection-${viewport.width}.png`) });
    await reselect.click();
    await expect(page.getByRole('region', { name: '公共花砖来源' })).toBeVisible();
    await expect(action.getByRole('button', { name: '先选择一组花砖', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: '重选花砖', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: '查看中央区', exact: true }).click();
    await page.getByRole('button', { name: '中央区 拿红砖', exact: true }).click();
    await page.getByRole('button', { name: '放入第 4 行', exact: true }).click();
    await action.getByRole('button', { name: '确认拿砖 · 第 4 行', exact: true }).click();
    await expect(action.getByRole('button', { name: '等待下一手', exact: true })).toBeVisible();
    await expect(heading.getByRole('timer')).toBeVisible();
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
  test(`Azul pages and authoritative draft at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const failures: string[] = [];
    page.on('pageerror', error => failures.push(error.message));
    await page.goto('/__dev/game?game=azul&scene=lobby&controls=0');
    await expect(page.getByRole('heading', { name: /一片花砖/ })).toBeVisible();
    const geometry = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width + 1);
    if (viewport.width < 768) {
      await expect(page.locator('[data-game-public-mobile="lobby"]')).toBeVisible();
      const header = await page.getByRole('banner').boundingBox();
      if (header) expect(header.height).toBeGreaterThanOrEqual(57);
    }
    await page.getByRole('button', { name: '创建房间', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: '取消', exact: true }).click();
    await page.goto('/__dev/game?game=azul&scene=play&controls=0');
    await expect(page.getByRole('region', { name: '公共花砖来源' })).toBeVisible();
    await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).first().click();
    await page.getByRole('button', { name: '放入第 3 行', exact: true }).click();
    await expect(page.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true })).toBeEnabled();
    const confirm = page.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true });
    expect((await confirm.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect((await page.getByRole('button', { name: '放入第 3 行', exact: true }).boundingBox())?.height).toBeGreaterThanOrEqual(24);
    await page.screenshot({ path: `../.artifacts/azul/play-${viewport.width}.png` });
    await page.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true }).click();
    await expect(page.getByRole('button', { name: '等待下一手', exact: true })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(failures).toEqual([]);
  });
}

test('Azul public pages, preparation and results use platform routes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const scene of ['rankings', 'guide', 'profile', 'room-ready', 'result']) {
    await page.goto(`/__dev/game?game=azul&scene=${scene}&controls=0`);
    await expect(page.locator('[data-game-shell]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: `../.artifacts/azul/${scene}-390.png` });
  }
  await expect(page.getByRole('heading', { name: '这一局，你铺得刚刚好。' })).toBeVisible();
});

test('Azul desktop lobby uses Acquire hero and list proportions', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const read = async (game: string) => {
    await page.goto(`/__dev/game?game=${game}&scene=lobby&controls=0`);
    await expect(page.getByRole('button', { name: '创建房间', exact: true })).toBeVisible();
    return page.evaluate(() => {
      const hero = document.querySelector('[data-game-lobby-hero]')!;
      return { height: hero.getBoundingClientRect().height, title: getComputedStyle(hero.querySelector('h1')!).fontSize };
    });
  };
  const acquire = await read('acquire');
  const azul = await read('azul');
  expect(azul).toEqual(acquire);
  expect(await page.locator('[data-game-room-list]').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(2);
  await page.screenshot({ path: '../.artifacts/azul/mobile-audit/azul-desktop-lobby.png' });
});

test('Azul public geometry and typography match the actual Acquire pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Preparation uses GameRoomPage and has its own route checks above.
  for (const scene of ['lobby', 'rankings', 'guide', 'profile']) {
    const read = async (game: string) => {
      await page.goto(`/__dev/game?game=${game}&scene=${scene}&controls=0`);
      await expect(page.locator('[data-game-shell-header], [data-game-match-topbar]')).toBeVisible();
      return page.evaluate(() => {
        const metrics = (selector: string) => {
          const element = document.querySelector<HTMLElement>(selector);
          if (!element) return undefined;
          const rect = element.getBoundingClientRect();
          const css = getComputedStyle(element);
          return { width: rect.width, height: rect.height, font: css.fontSize, lineHeight: css.lineHeight, padding: css.padding, radius: css.borderRadius };
        };
        return {
          header: metrics('[data-game-shell-header]') ?? metrics('[data-game-match-topbar]'),
          brand: metrics('[data-game-brand] b'),
          title: metrics('[data-game-public-mobile] h1'),
          hero: metrics('[data-game-mobile-lobby-hero]'),
          facts: metrics('[data-game-mobile-lobby-facts]'),
          button: metrics('[data-game-mobile-lobby-hero] button'),
        };
      });
    };
    const acquire = await read('acquire');
    const azul = await read('azul');
    expect(azul.header).toEqual(acquire.header);
    expect(azul.brand?.font).toEqual(acquire.brand?.font);
    expect(azul.title?.font).toEqual(acquire.title?.font);
    expect(azul.title?.lineHeight).toEqual(acquire.title?.lineHeight);
    expect(azul.hero).toEqual(acquire.hero);
    expect(azul.facts?.height).toEqual(acquire.facts?.height);
    if (azul.button && acquire.button) {
      const { font: azulFont, lineHeight: azulLine, width: azulWidth, ...azulGeometry } = azul.button;
      const { font: acquireFont, lineHeight: acquireLine, width: acquireWidth, ...acquireGeometry } = acquire.button;
      expect(azulGeometry).toEqual(acquireGeometry);
      expect(Math.abs(azulWidth - acquireWidth)).toBeLessThanOrEqual(8);
      expect(parseFloat(azulLine)).toBeGreaterThanOrEqual(parseFloat(azulFont)); expect(parseFloat(acquireLine)).toBeGreaterThanOrEqual(parseFloat(acquireFont));
      expect(parseFloat(azulFont)).toBeGreaterThanOrEqual(12); expect(parseFloat(acquireFont)).toBeGreaterThanOrEqual(12);
    }
  }
});

for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 800 }, { width: 320, height: 568 }]) {
  test(`Azul four-player mobile geometry at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/__dev/game?game=azul&scene=play-four&controls=0');
    await expect(page.locator('.az-factory-card')).toHaveCount(9);
    await expect(page.locator('.az-player-strip > button')).toHaveCount(4);
    const supplies = await page.evaluate(() => [...document.querySelectorAll('.az-factory-card')].map(element => {
      const card = element.getBoundingClientRect();
      return { height: card.height, fits: [...element.querySelectorAll('.az-tile')].every(tile => {
        const rect = tile.getBoundingClientRect();
        return rect.left >= card.left && rect.right <= card.right && rect.top >= card.top && rect.bottom <= card.bottom;
      }) };
    }));
    expect(supplies.every(card => card.fits && card.height >= 24)).toBe(true);
    await page.screenshot({ path: `../.artifacts/azul/mobile-audit/four-source-${viewport.width}.png` });
    await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).click();
    await page.getByRole('button', { name: '放入第 3 行', exact: true }).click();
    await expect(page.locator('.az-source-panel')).toHaveCount(1);
    const board = await page.locator('.az-player-board').boundingBox();
    const dock = await page.locator('[data-game-board-actions]').boundingBox();
    const floor = await page.getByRole('button', { name: '全部放入地板行' }).boundingBox();
    const gutter = 14;
    expect(board?.x).toBe(gutter);
    expect(board?.width).toBe(viewport.width - gutter * 2);
    expect((floor?.y ?? 0) + (floor?.height ?? 0)).toBeLessThanOrEqual((dock?.y ?? 0) + .5);
    const confirm = page.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true });
    expect((await confirm.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect((await page.getByRole('button', { name: '放入第 3 行', exact: true }).boundingBox())?.height).toBeGreaterThanOrEqual(24);
    expect(await page.locator('.az-player-strip > button').evaluateAll(elements => Math.min(...elements.map(element => element.getBoundingClientRect().height)))).toBeGreaterThanOrEqual(36);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: `../.artifacts/azul/mobile-audit/four-board-${viewport.width}.png` });
  });
}

test('Azul mobile round ledger and final review omit empty supplies', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/__dev/game?game=azul&scene=round&controls=0');
  await expect(page.getByRole('heading', { name: '轮末上墙', exact: true })).toBeVisible();
  await expect(page.locator('.az-source-panel')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /开始下一轮|已确认，等待同桌/, exact: true })).toBeVisible();
  await page.screenshot({ path: '../.artifacts/azul/mobile-audit/round-390.png' });
  await page.goto('/__dev/game?game=azul&scene=result&controls=0');
  await page.getByRole('button', { name: '查看作品墙面', exact: true }).click();
  await expect(page.locator('.az-player-board')).toBeVisible();
  await expect(page.locator('.az-source-panel')).toHaveCount(0);
  await page.getByRole('button', { name: '返回结算', exact: true }).click();
  await expect(page.getByRole('heading', { name: '这一局，你铺得刚刚好。' })).toBeVisible();
});

test('Azul short-screen overflow preview keeps the floor visible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/__dev/game?game=azul&scene=play-four&controls=0');
  await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
  await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).click();
  await page.getByRole('button', { name: '放入第 1 行', exact: true }).click();
  await expect(page.locator('.az-floor .az-tile-ghost:not(.az-tile-first)')).toHaveCount(1);
  const floor = await page.getByRole('button', { name: '全部放入地板行' }).boundingBox();
  const dock = await page.locator('[data-game-board-actions]').boundingBox();
  expect((floor?.y ?? 0) + (floor?.height ?? 0)).toBeLessThanOrEqual((dock?.y ?? 0) + .5);
  await page.screenshot({ path: '../.artifacts/azul/mobile-audit/overflow-board-320.png' });
});

test('Azul mobile empty history stays compact and unframed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/pam-api/platform/auth/profile', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: { user_id: '1', display_name: '移动端玩家', email: 'player@gamebus.online', avatar: '', roles: ['player'] } } }));
  await page.route('**/pam-api/platform/history/stats?**', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: { totalGames: 0, wins: 0, winRate: 0, avgScore: 0 } } }));
  await page.route('**/pam-api/platform/history/games?**', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: { games: [], page: { limit: 20, offset: 0, total: 0, hasMore: false } } } }));
  await page.goto('/game/acquire/me');
  const reference = page.locator('[data-game-mobile-empty="profile"]');
  await expect(reference).toBeVisible();
  const acquire = await reference.evaluate(element => ({ height: element.getBoundingClientRect().height, width: element.getBoundingClientRect().width, border: getComputedStyle(element).borderTopWidth }));
  await page.goto('/game/azul/me');
  const empty = page.locator('[data-game-mobile-empty="profile"]');
  await expect(empty).toBeVisible();
  await expect(empty.getByText('还没有作品记录。')).toBeVisible();
  await expect(empty.locator('.az-empty')).toHaveCount(0);
  const geometry = await empty.evaluate(element => ({ height: element.getBoundingClientRect().height, width: element.getBoundingClientRect().width, border: getComputedStyle(element).borderTopWidth }));
  expect(geometry).toEqual(acquire);
  await page.screenshot({ path: '../.artifacts/azul/mobile-audit/empty-profile-390.png' });
});
