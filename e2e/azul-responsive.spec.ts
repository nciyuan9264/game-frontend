import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 360, height: 800 }, { width: 320, height: 568 }]) {
  test(`Azul instructions, timer, teaching and central reselect at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/game/azul/match?__preview=1&game=azul&scene=play&roomID=PREVIEW-AZUL&controls=0&azulSource=center');
    const heading = page.locator(viewport.width < 768 ? '[data-game-mobile-topbar]' : '[data-game-desktop-topbar]');
    const countdown = heading.getByRole('timer');
    await expect(countdown).toHaveText(/\d+:\d{2}/);
    await page.evaluate(() => document.fonts.ready);
    const first = await countdown.textContent();
    await expect.poll(async () => countdown.textContent()).not.toBe(first);
    await expect(heading).not.toContainText('轮到你');
    const action = page.locator(viewport.width < 768 ? '.az-mobile-action' : '.az-play-grid > aside');
    const instruction = action.getByRole('heading', { name: '从工坊或中央区选择一种颜色' });
    await expect(instruction.locator('br')).toHaveCount(0);
    if (viewport.width < 768) expect((await instruction.boundingBox())?.height).toBeLessThanOrEqual(20);
    await page.screenshot({ path: test.info().outputPath(`source-${viewport.width}.png`) });
    await heading.getByRole('button', { name: viewport.width < 768 ? '玩法说明' : '规则', exact: true }).click();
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
    await page.getByRole('button', { name: '中央区 拿黄砖', exact: true }).click();
    await page.getByRole('button', { name: '放入第 3 行', exact: true }).click();
    await expect(action.getByRole('button', { name: '确认拿砖 · 第 3 行' })).toBeEnabled();
    const reselect = action.getByRole('button', { name: '重选花砖', exact: true });
    expect((await reselect.boundingBox())?.height).toBeGreaterThanOrEqual(36);
    await page.screenshot({ path: test.info().outputPath(`central-selection-${viewport.width}.png`) });
    await reselect.click();
    await expect(page.getByRole('region', { name: '公共花砖来源' })).toBeVisible();
    await expect(action.getByRole('button', { name: '先选择一组花砖', exact: true })).toBeDisabled();
    await expect(action.getByRole('button', { name: '重选花砖', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: '中央区 拿黄砖', exact: true }).click();
    await page.getByRole('button', { name: '放入第 3 行', exact: true }).click();
    await action.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true }).click();
    await expect(action.getByRole('button', { name: '等待下一手', exact: true })).toBeVisible();
    await expect(heading.getByRole('timer')).toHaveCount(0);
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
    if (viewport.width < 768) await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).first().click();
    await page.getByRole('button', { name: '放入第 3 行', exact: true }).click();
    await expect(page.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true })).toBeEnabled();
    const confirm = page.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true });
    expect((await confirm.boundingBox())?.height).toBeGreaterThanOrEqual(40);
    expect((await page.getByRole('button', { name: '放入第 3 行', exact: true }).boundingBox())?.height).toBeGreaterThanOrEqual(40);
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
    return page.evaluate(game => {
      const hero = document.querySelector(game === 'azul' ? '.az-lobby-hero' : '[class*="_hero_"]')!;
      return { height: hero.getBoundingClientRect().height, title: getComputedStyle(hero.querySelector('h1')!).fontSize };
    }, game);
  };
  const acquire = await read('acquire');
  const azul = await read('azul');
  expect(azul).toEqual(acquire);
  expect(await page.locator('.az-room-list').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(2);
  await page.screenshot({ path: '../.artifacts/azul/mobile-audit/azul-desktop-lobby.png' });
});

test('Azul public geometry and typography match the actual Acquire pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const scene of ['lobby', 'rankings', 'guide', 'profile', 'room-ready']) {
    const read = async (game: string) => {
      await page.goto(`/__dev/game?game=${game}&scene=${scene}&controls=0`);
      await expect(page.locator('[data-game-shell-header]')).toBeVisible();
      return page.evaluate(() => {
        const metrics = (selector: string) => {
          const element = document.querySelector<HTMLElement>(selector);
          if (!element) return undefined;
          const rect = element.getBoundingClientRect();
          const css = getComputedStyle(element);
          return { width: rect.width, height: rect.height, font: css.fontSize, lineHeight: css.lineHeight, padding: css.padding, radius: css.borderRadius };
        };
        return {
          header: metrics('[data-game-shell-header]'),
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
    expect(azul.button).toEqual(acquire.button);
  }
});

for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 800 }, { width: 320, height: 568 }]) {
  test(`Azul four-player mobile geometry at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/__dev/game?game=azul&scene=play-four&controls=0');
    await expect(page.locator('.az-factory-circle')).toHaveCount(9);
    await expect(page.locator('.az-player-strip > button')).toHaveCount(4);
    const circles = await page.evaluate(() => {
      const elements = [...document.querySelectorAll('.az-factory-circle')];
      const centers = elements.map(element => {
        const rect = element.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      });
      const clearance = elements.flatMap(element => {
        const circle = element.getBoundingClientRect();
        const cx = circle.left + circle.width / 2;
        const cy = circle.top + circle.height / 2;
        return [...element.querySelectorAll('.az-tile')].flatMap(tile => {
          const rect = tile.getBoundingClientRect();
          return [[rect.left, rect.top], [rect.right, rect.top], [rect.left, rect.bottom], [rect.right, rect.bottom]]
            .map(([x, y]) => circle.width / 2 - Math.hypot(x - cx, y - cy));
        });
      });
      return { minClearance: Math.min(...clearance), horizontal: centers[1].x - centers[0].x, vertical: centers[3].y - centers[0].y };
    });
    expect(circles.minClearance).toBeGreaterThanOrEqual(4);
    expect(Math.abs(circles.horizontal - circles.vertical)).toBeLessThanOrEqual(.5);
    await page.screenshot({ path: `../.artifacts/azul/mobile-audit/four-source-${viewport.width}.png` });
    await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).click();
    await page.getByRole('button', { name: '放入第 3 行', exact: true }).click();
    await expect(page.locator('.az-source-panel')).toHaveCount(0);
    await page.locator('[data-game-scroll-region="azul-placement-board"]').focus();
    await page.keyboard.press('End');
    await expect.poll(async () => {
      const floor = await page.getByRole('button', { name: '全部放入地板行' }).boundingBox();
      const dock = await page.locator('.az-mobile-action').boundingBox();
      return floor!.y + floor!.height - dock!.y;
    }).toBeLessThanOrEqual(.5);
    const board = await page.locator('.az-player-board').boundingBox();
    const dock = await page.locator('.az-mobile-action').boundingBox();
    const floor = await page.getByRole('button', { name: '全部放入地板行' }).boundingBox();
    expect(board?.x).toBe(8);
    expect(board?.width).toBe(viewport.width - 16);
    expect((floor?.y ?? 0) + (floor?.height ?? 0)).toBeLessThanOrEqual((dock?.y ?? 0) + .5);
    const confirm = page.getByRole('button', { name: '确认拿砖 · 第 3 行', exact: true });
    expect((await confirm.boundingBox())?.height).toBe(44);
    expect(await confirm.evaluate(element => getComputedStyle(element).fontSize)).toBe('12px');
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
  await expect(page.getByRole('button', { name: '开始下一轮', exact: true })).toBeVisible();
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
  await expect(page.locator('.az-player-board .az-floor-note')).toHaveText('溢出 1 块');
  await expect(page.locator('.az-mobile-action')).not.toContainText('溢出');
  await page.locator('[data-game-scroll-region="azul-placement-board"]').focus();
  await page.keyboard.press('End');
  await expect.poll(async () => {
    const floor = await page.getByRole('button', { name: '全部放入地板行' }).boundingBox();
    const dock = await page.locator('.az-mobile-action').boundingBox();
    return floor!.y + floor!.height - dock!.y;
  }).toBeLessThanOrEqual(.5);
  const floor = await page.getByRole('button', { name: '全部放入地板行' }).boundingBox();
  const dock = await page.locator('.az-mobile-action').boundingBox();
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
