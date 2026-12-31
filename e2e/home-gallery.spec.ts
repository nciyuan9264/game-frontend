import { expect, test, type Page } from '@playwright/test';
import { featuredGameKey, gameCatalog } from '../src/features/home/model/gameCatalog';

async function mockProfile(page: Page) {
  await page.route('**/pam-api/platform/auth/profile', route => route.fulfill({
    json: { status_code: 200, message: 'ok', data: {
      user_id: 'gallery-test', display_name: '画廊玩家', roles: ['player'],
    } },
  }));
  await page.route('**/pam-api/platform/auth/acquisition-survey', route => route.fulfill({
    json: { status_code: 200, message: 'ok', data: { completed: true, source: 'friend', options: [] } },
  }));
}

const featuredGame = gameCatalog.find(game => game.key === featuredGameKey)!;
const singlePlayerGameKeys = gameCatalog
  .filter(game => Number(game.players.match(/\d+/)?.[0]) === 1)
  .map(game => game.key).sort();

async function expectSinglePlayerGames(page: Page) {
  const cards = page.locator('.game-card');
  await expect(cards).toHaveCount(singlePlayerGameKeys.length);
  const keys = await cards.evaluateAll(elements => elements.map(element => element.getAttribute('data-game-id')).sort());
  expect(keys).toEqual(singlePlayerGameKeys);
}

async function chooseOption(page: Page, label: string, option: string) {
  const select = page.getByRole('combobox', { name: label });
  await page.locator('.ant-select-selector').filter({ has: select }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
  await expect(select).toHaveAttribute('aria-expanded', 'false');
}

test.beforeEach(async ({ page }) => { await mockProfile(page); });

test('Hunao pale badges and emblem use a readable foreground', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: '查看胡闹运动会详情', exact: true }).click();
  const dialog = page.locator('dialog');
  const colors = await dialog.locator('.game-tags > span, .dialog-emblem').evaluateAll(nodes => nodes.map(node => ({ color: getComputedStyle(node).color, background: getComputedStyle(node).backgroundColor })));
  const luminance = (color: string) => {
    const channels = color.match(/\d+/g)!.slice(0, 3).map(value => Number(value) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  };
  expect(colors).toHaveLength(5);
  for (const pair of colors) { const a = luminance(pair.color), b = luminance(pair.background); expect((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toBeGreaterThanOrEqual(4.5); }
});

test('the requested ten games expose the testing tag without covering their genre', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const expected = ['hunao', 'cascadia', 'sevenwonders', 'goldminer', 'carcassonne', 'catan', 'tickettoride', 'warchest', 'forsale', 'loveletter'].sort();
  await expect(page.locator('.game-card')).toHaveCount(gameCatalog.length);
  const ids = await page.locator('.game-card').filter({ has: page.locator('.game-testing-tag') }).evaluateAll(cards => cards.map(card => card.getAttribute('data-game-id')).sort());
  expect(ids).toEqual(expected);
  for (const id of expected) {
    const card = page.locator(`[data-game-id="${id}"]`), tag = card.locator('.game-testing-tag');
    await expect(tag).toHaveText('内测中');
    const boxes = await card.evaluate(card => { const tag = card.querySelector('.game-testing-tag')!.getBoundingClientRect(), genre = card.querySelector('.art-category')!.getBoundingClientRect(), bounds = card.getBoundingClientRect(); return { fits: tag.left >= bounds.left && tag.right <= bounds.right, apart: genre.right <= tag.left }; });
    expect(boxes).toEqual({ fits: true, apart: true });
  }
  await page.getByPlaceholder('搜索游戏、玩法或关键词').fill('内测中');
  await expect(page.locator('.game-card')).toHaveCount(10);
});

for (const [width, height, columns] of [
  [320, 568, 2], [360, 800, 2], [390, 844, 2], [599, 800, 2], [600, 800, 3],
  [700, 640, 3], [767, 761, 3], [768, 760, 3], [1024, 768, 3],
  [1199, 900, 3], [1200, 900, 4], [1440, 900, 4], [1920, 1080, 4], [2560, 1440, 4],
]) {
  test(`gallery keeps controls and content usable at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('.game-card')).toHaveCount(gameCatalog.length);
    await expect(page.locator('.game-card').first()).toHaveAttribute('data-game-id', featuredGameKey);
    await expect(page.getByRole('navigation', { name: '主导航' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /收藏/ })).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    const layout = await page.evaluate(() => {
      const root = document.querySelector('.app-shell')!;
      const main = document.querySelector('main')!;
      const category = document.querySelector('.category-list')!;
      const grid = document.querySelector('.game-grid')!;
      const cards = [...grid.querySelectorAll<HTMLElement>('.game-card')];
      const first = cards[0].getBoundingClientRect();
      const second = cards[1].getBoundingClientRect();
      const community = document.querySelector('.community-button')!.getBoundingClientRect();
      return {
        columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        sameRow: Math.abs(first.top - second.top) <= 1 && second.left > first.right,
        cardContentFits: cards.every(card => {
          const bounds = card.getBoundingClientRect();
          return [...card.querySelectorAll<HTMLElement>('.card-name-row h3,.card-meta>span')].every(element => {
            const rect = element.getBoundingClientRect();
            return rect.left >= bounds.left && rect.right <= bounds.right
              && element.scrollWidth <= element.clientWidth + 1;
          });
        }),
        documentFits: document.documentElement.scrollWidth <= innerWidth,
        documentDoesNotScroll: document.documentElement.scrollHeight <= innerHeight,
        rootScrolls: root.scrollHeight > root.clientHeight,
        mainWidth: main.getBoundingClientRect().width,
        categoryHidesScrollbar: category.scrollWidth <= category.clientWidth
          || getComputedStyle(category).scrollbarWidth === 'none',
        communityWidth: community.width, communityHeight: community.height,
      };
    });
    expect(layout.columns).toBe(columns);
    expect(layout.sameRow).toBe(true);
    expect(layout.cardContentFits).toBe(true);
    expect(layout.documentFits).toBe(true);
    expect(layout.documentDoesNotScroll).toBe(true);
    expect(layout.rootScrolls).toBe(true);
    expect(layout.mainWidth).toBeLessThanOrEqual(1456);
    expect(layout.categoryHidesScrollbar).toBe(true);
    expect(layout.communityWidth).toBeGreaterThanOrEqual(44);
    expect(layout.communityHeight).toBeGreaterThanOrEqual(44);
    await page.getByRole('button', { name: `探索${featuredGame.title}` }).click();
    const dialog = page.getByRole('dialog', { name: featuredGame.title });
    await expect(dialog).toBeVisible();
    const footer = dialog.getByRole('link', { name: `进入${featuredGame.title}大厅`, exact: true });
    await expect(footer).toBeInViewport();
    await expect(footer).toHaveAttribute('href', featuredGame.route);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: `探索${featuredGame.title}` })).toBeFocused();
  });
}

test('search, combined filters, sorting and empty recovery use the full catalog', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('.game-card');
  await page.getByRole('textbox', { name: '搜索游戏' }).fill('密码');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toHaveAttribute('data-game-id', 'davinci');
  await page.getByRole('button', { name: '清空搜索' }).click();
  await chooseOption(page, '游戏人数', '1 人可玩');
  await expectSinglePlayerGames(page);
  await chooseOption(page, '游戏时长', '60 分钟以上');
  await expect(cards).toHaveCount(0);
  await expect(page.getByText('还没找到这张桌。')).toBeVisible();
  await page.getByRole('button', { name: '清除筛选' }).click();
  await expect(cards).toHaveCount(gameCatalog.length);
  await page.getByRole('button', { name: '抽象对弈', exact: true }).click();
  const abstractGames = gameCatalog.filter(game => (game.categories as readonly string[]).includes('abstract'));
  await expect(cards).toHaveCount(abstractGames.length);
  await page.getByRole('button', { name: '重置筛选' }).click();
  await chooseOption(page, '游戏排序', '时长从短到长');
  const ids = await cards.evaluateAll(elements => elements.map(element => element.getAttribute('data-game-id')));
  const times = ids.map(id => {
    const game = gameCatalog.find(item => item.key === id)!;
    return Math.max(...(game.duration.match(/\d+/g) ?? []).map(Number));
  });
  expect(times).toEqual([...times].sort((a, b) => a - b));
});

test('select menus support keyboard selection, cancel and outside click', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const players = page.getByRole('combobox', { name: '游戏人数' });
  await page.locator('.ant-select-selector').filter({ has: players }).click();
  await expect(players).toHaveAttribute('aria-expanded', 'true');
  await players.press('ArrowDown');
  await players.press('Enter');
  await expect(players).toHaveAttribute('aria-expanded', 'false');
  await expectSinglePlayerGames(page);
  await page.locator('.ant-select-selector').filter({ has: players }).click();
  await expect(page.getByRole('option', { name: '1 人可玩', exact: true })).toHaveAttribute('aria-selected', 'true');
  await players.press('ArrowDown');
  await players.press('Escape');
  await expect(players).toHaveAttribute('aria-expanded', 'false');
  await expect(players).toBeFocused();
  await expectSinglePlayerGames(page);
  await page.locator('.ant-select-selector').filter({ has: players }).click();
  await page.getByRole('heading', { name: '发现你的下一局' }).click();
  await expect(players).toHaveAttribute('aria-expanded', 'false');
  await expectSinglePlayerGames(page);
});

for (const width of [320, 1440]) {
  test(`select popups stay inside the viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 568 });
    await page.goto('/');
    for (const label of ['游戏人数', '游戏时长', '游戏排序']) {
      const select = page.getByRole('combobox', { name: label });
      await page.locator('.ant-select-selector').filter({ has: select }).click();
      await expect(select).toHaveAttribute('aria-expanded', 'true');
      const listbox = page.locator(`[id="${await select.getAttribute('aria-controls')}"]`);
      const menu = page.locator('.ant-select-dropdown').filter({ has: listbox });
      const selected = menu.getByRole('option', { selected: true });
      await expect(selected).toBeVisible();
      await expect.poll(async () => (await selected.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      const bounds = await menu.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      expect(bounds!.y).toBeGreaterThanOrEqual(0);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(568);
      await select.press('Escape');
      await expect(menu).toBeHidden();
    }
  });
}

test('every game opens its own details with keyboard tabs and real route links', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.game-card')).toHaveCount(gameCatalog.length);
  await page.evaluate(() => document.fonts.ready);
  for (const game of gameCatalog) {
    const trigger = page.getByRole('button', { name: `查看${game.title}详情`, exact: true });
    await trigger.scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator(`[data-game-id="${game.key}"] img`).evaluate(image =>
      (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0)).toBeTruthy();
    const scrollBefore = await page.locator('.app-shell').evaluate(root => root.scrollTop);
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: game.title, exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: /收藏/ })).toHaveCount(0);
    await dialog.getByRole('tab', { name: '关于这款游戏' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(dialog.getByRole('tab', { name: '玩法速览' })).toBeFocused();
    await expect(dialog.getByRole('tabpanel').locator('li')).toHaveCount(3);
    await expect(dialog.getByRole('link', { name: `进入${game.title}大厅`, exact: true })).toHaveAttribute('href', game.route);
    await expect(dialog.getByRole('link', { name: '完整玩法', exact: true })).toHaveAttribute('href', game.guideRoute);
    await expect(dialog.getByRole('link', { name: '排行', exact: true })).toHaveAttribute('href', game.rankingsRoute);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    expect(await page.locator('.app-shell').evaluate(root => root.scrollTop)).toBeCloseTo(scrollBefore, 0);
  }
});

test('community opens on demand and search shortcut respects the active dialog', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: '搜索游戏' })).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('textbox', { name: '搜索游戏' })).toBeFocused();
  const trigger = page.getByRole('button', { name: '玩家社区', exact: true }).first();
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: '下一局，一起玩。' });
  await expect(dialog.getByRole('img')).toBeVisible();
  await page.keyboard.press('Control+k');
  expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('enlarged text and reduced motion keep discovery and dialog actions reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const enlargeText = () => {
    const values = [...document.querySelectorAll<HTMLElement>('.app-shell *')]
      .filter(element => !element.closest('svg') && !element.closest('[aria-hidden="true"]'))
      .map(element => ({ element, size: parseFloat(getComputedStyle(element).fontSize) }));
    values.forEach(({ element, size }) => element.style.setProperty('font-size', `${size * 2}px`, 'important'));
  };
  await page.evaluate(enlargeText);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button', { name: `探索${featuredGame.title}` }).click();
  const dialog = page.getByRole('dialog', { name: featuredGame.title });
  // The dialog is newly mounted; enlarge its text separately.
  await dialog.evaluate(element => {
    const values = [...element.querySelectorAll<HTMLElement>('*')]
      .filter(node => !node.closest('svg'))
      .map(node => ({ node, size: parseFloat(getComputedStyle(node).fontSize) }));
    values.forEach(({ node, size }) => node.style.setProperty('font-size', `${size * 2}px`, 'important'));
  });
  await expect(dialog.getByRole('link', { name: `进入${featuredGame.title}大厅`, exact: true })).toBeInViewport();
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  await dialog.getByRole('tab', { name: '玩法速览' }).click();
  await expect(dialog.getByRole('tabpanel').locator('li')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: `探索${featuredGame.title}` })).toBeFocused();
});
