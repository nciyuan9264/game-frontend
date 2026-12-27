import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import type { GameSnapshot } from '../src/features/azul/model/session';

type Packet = { roomID: string; matchID: string; seq: number; view: { azul: GameSnapshot } };
const fixtures = {
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-observer.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-motion.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-round-flow.json', import.meta.url), 'utf8')),
} as Record<string, Packet>;
async function install(page: Page, initial = '4_initial') {
  const p = fixtures[initial], v = p.view.azul;
  let socket: { send: (message: string) => void } | undefined;
  await page.route('**/pam-api/**', route => {
    const data = route.request().url().includes('/auth/profile')
      ? { user_id: v.playerId, display_name: '你', avatar: '', roles: ['player'] }
      : { roomID: p.roomID, gameType: 'azul', ownerPlayerID: v.ownerID, maxPlayers: 4, status: 'playing', visibility: 'private', currentMatchID: p.matchID,
        players: Object.values(v.roomData.players), metrics: { azul: { progressCurrent: 0, progressTotal: 0 } } };
    return route.fulfill({ json: { status_code: 0, message: 'ok', data } });
  });
  await page.routeWebSocket(() => true, async ws => { socket = ws; await new Promise(resolve => setTimeout(resolve, 100)); ws.send(JSON.stringify(p)); });
  await page.goto(`/game/azul/match?roomID=${p.roomID}`);
  await expect(page.locator('[data-game-match-topbar]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return (key: string) => socket!.send(JSON.stringify(fixtures[key]));
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Azul single-row players follow turns without moving the table at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const send = await install(page);
    const rail = page.locator('[data-game-scroll-region="azul-players"]');
    const table = page.locator('.az-play-grid'), footer = page.locator(viewport.width < 768 ? '[data-game-match-actions]' : '.az-play-grid > aside');
    const before = { table: await table.boundingBox(), footer: await footer.boundingBox(), rail: await rail.boundingBox() };
    const ys = await rail.locator('button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
    expect(Math.max(...ys) - Math.min(...ys)).toBe(0);
    if (viewport.width < 768) expect(await rail.evaluate(node => node.scrollWidth - node.clientWidth)).toBeGreaterThan(100);
    for (const key of ['4_move_1', '4_move_2', '4_move_3']) {
      send(key);
      const id = fixtures[key].view.azul.roomData.currentPlayer;
      const active = rail.locator('[aria-current="true"]');
      await expect(active).toHaveAttribute('data-azul-player', id);
      await expect.poll(async () => {
        const r = (await rail.boundingBox())!, a = (await active.boundingBox())!;
        return a.x >= r.x - 1 && a.x + a.width <= r.x + r.width + 1;
      }).toBe(true);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(await table.boundingBox()).toEqual(before.table);
      expect(await footer.boundingBox()).toEqual(before.footer);
      expect((await rail.boundingBox())!.height).toBe(before.rail!.height);
    }
    if (viewport.width < 768) {
      const left = await rail.evaluate(node => node.scrollLeft);
      expect(left).toBeGreaterThan(100);
      await rail.focus(); await page.keyboard.press('ArrowLeft');
      await expect.poll(() => rail.evaluate(node => node.scrollLeft)).toBeLessThan(left - 50);
    }
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.screenshot({ path: test.info().outputPath(`players-${viewport.width}.png`) });
  });

  test(`Azul merged turn summary keeps only essential information and stable height at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport); await install(page);
    const table = page.locator('.az-play-grid'), footer = page.locator(viewport.width < 768 ? '[data-game-match-actions]' : '.az-play-grid > aside');
    const before = { table: await table.boundingBox(), footer: await footer.boundingBox() };
    if (viewport.width < 768) await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).first().click();
    const summary = page.locator('.az-placement-summary');
    await expect(summary.locator('.az-round-forecast-inline')).toHaveCount(1);
    await expect(page.locator('.az-personal-board > .az-round-forecast')).toHaveCount(0);
    const initial = (await summary.boundingBox())!, samples = [initial];
    expect(initial.height).toBeLessThanOrEqual(120);
    for (const name of ['放入第 2 行', '放入第 1 行', '全部放入地板行', '放入第 4 行']) {
      await page.getByRole('button', { name, exact: true }).click();
      await expect(summary.locator('.az-turn-impact')).toContainText(/放入|地板/);
      samples.push((await summary.boundingBox())!);
      expect(await table.boundingBox()).toEqual(before.table);
      expect(await footer.boundingBox()).toEqual(before.footer);
    }
    expect(Math.max(...samples.map(box => box.height)) - Math.min(...samples.map(box => box.height))).toBeLessThanOrEqual(.5);
    await page.screenshot({ path: test.info().outputPath(`summary-${viewport.width}.png`) });
    await writeFile(test.info().outputPath('summary-geometry.json'), JSON.stringify({ viewport, samples }, null, 2));
    await page.getByRole('button', { name: '重选花砖', exact: true }).click();
    expect(await table.boundingBox()).toEqual(before.table);
    expect(await footer.boundingBox()).toEqual(before.footer);
  });
}

test('Azul observation defaults off, both switches sync, and the preference survives reload', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const send = await install(page);
  send('4_move_1');
  await expect(page.locator(`[data-azul-player="${fixtures['4_move_1'].view.azul.roomData.currentPlayer}"]`)).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: '查看阿禾的墙面', exact: true }).click();
  const manual = page.getByRole('dialog', { name: '同桌的作品', exact: true });
  const toggle = manual.getByRole('switch', { name: '自动查看对手作品' });
  await expect(toggle).not.toBeChecked(); await toggle.check();
  await expect(manual).toBeVisible();
  await manual.getByRole('button', { name: '关闭面板' }).click();
  const automatic = page.getByRole('dialog', { name: '阿禾的本回合' });
  await expect(automatic).toBeVisible();
  // Switching off destroys this dialog; verify dismissal and the persisted setting below.
  await automatic.getByRole('switch', { name: '自动查看对手作品' }).click();
  await expect(automatic).toHaveCount(0);
  send('4_move_2'); await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: '显示设置', exact: true }).click();
  const settings = page.getByRole('dialog', { name: '显示设置', exact: true });
  await expect(settings.getByRole('switch', { name: '自动查看对手作品' })).not.toBeChecked();
  await settings.getByRole('switch', { name: '自动查看对手作品' }).check();
  await settings.getByRole('button', { name: '关闭面板' }).click();
  const next = page.getByRole('dialog', { name: '南风的本回合' });
  await expect(next).toBeVisible(); await next.getByRole('button', { name: '关闭面板' }).click();
  await page.reload(); await expect(page.locator('[data-game-match-topbar]')).toBeVisible();
  await page.getByRole('button', { name: '显示设置', exact: true }).click();
  await expect(settings.getByRole('switch', { name: '自动查看对手作品' })).toBeChecked();
  await settings.getByRole('switch', { name: '自动查看对手作品' }).uncheck();
  await page.reload(); await expect(page.locator('[data-game-match-topbar]')).toBeVisible();
  await page.getByRole('button', { name: '显示设置', exact: true }).click();
  await expect(settings.getByRole('switch', { name: '自动查看对手作品' })).not.toBeChecked();
});

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Azul artwork uses equal body padding and card gap at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport); await install(page, '4_move_2');
    await page.getByRole('button', { name: '查看阿禾的墙面', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: '同桌的作品' }), body = dialog.locator('[data-game-dialog-body]');
    await expect(body.locator('.az-turn-summary')).toHaveCount(1);
    await expect(body.locator('.az-round-forecast')).toHaveClass(/az-round-forecast-inline/);
    const geometry = await body.evaluate(node => {
      const style = getComputedStyle(node), content = node.querySelector<HTMLElement>('.az-opponent-turn')!;
      const first = content.children[0].getBoundingClientRect(), second = content.children[1].getBoundingClientRect();
      return { padding: ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].map(key => parseFloat(style[key as keyof CSSStyleDeclaration] as string)), gap: parseFloat(getComputedStyle(content).gap), distance: second.top - first.bottom };
    });
    for (const padding of geometry.padding) expect(padding).toBe(geometry.gap);
    expect(geometry.distance).toBeCloseTo(geometry.gap, 1);
    await expect(dialog.locator('[data-game-dialog-footer]').getByRole('switch')).toBeInViewport();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.screenshot({ path: test.info().outputPath(`artwork-${viewport.width}.png`) });
    await writeFile(test.info().outputPath('dialog-spacing.json'), JSON.stringify(geometry, null, 2));
  });
}

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Azul own artwork stays on the table and matches its dialog at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport); await install(page, '4_next_round');
    const data = fixtures['4_next_round'].view.azul, own = page.locator('.az-personal-board .az-player-board');
    const source = page.locator('.az-source-panel'), topbar = page.locator('[data-game-match-topbar]');
    const footer = page.locator(viewport.width < 768 ? '[data-game-match-actions]' : '.az-play-grid > aside');
    const chrome = { topbar: await topbar.boundingBox(), footer: await footer.boundingBox() };
    await expect(source).toBeVisible(); await expect(own).toHaveCount(1);
    await expect(own.locator('header > strong')).toContainText(String(data.playerData[data.playerId].score));
    if (viewport.width < 768) {
      const sourceBox = (await source.boundingBox())!, ownBox = (await own.boundingBox())!;
      expect(sourceBox.y).toBeGreaterThan(ownBox.y + ownBox.height);
    }
    await own.scrollIntoViewIfNeeded();
    await expect(own.getByRole('heading', { name: '你的作品' })).toBeInViewport();
    await expect(own.locator('.az-floor')).toBeInViewport();
    expect(await topbar.boundingBox()).toEqual(chrome.topbar); expect(await footer.boundingBox()).toEqual(chrome.footer);
    const boardState = () => own.evaluate(node => ({ score: node.querySelector('header > strong')?.textContent,
      tiles: [...node.querySelectorAll('.az-pattern-row .az-tile, .az-wall-row .az-tile, .az-floor .az-tile')].map(tile => tile.className) }));
    const before = await boardState();
    await page.screenshot({ path: test.info().outputPath(`inline-artwork-${viewport.width}.png`) });
    await page.locator(`[data-azul-player="${data.playerId}"]`).click();
    const dialog = page.getByRole('dialog', { name: '同桌的作品' }), modalBoard = dialog.locator('.az-player-board');
    await expect(modalBoard).toBeVisible();
    const modalState = await modalBoard.evaluate(node => ({ score: node.querySelector('header > strong')?.textContent,
      tiles: [...node.querySelectorAll('.az-pattern-row .az-tile, .az-wall-row .az-tile, .az-floor .az-tile')].map(tile => tile.className) }));
    expect(modalState).toEqual(before);
    await dialog.getByRole('button', { name: '关闭面板' }).click();
    await expect(own.getByRole('heading', { name: '你的作品' })).toBeInViewport();
    expect(await boardState()).toEqual(before);
    expect(await topbar.boundingBox()).toEqual(chrome.topbar); expect(await footer.boundingBox()).toEqual(chrome.footer);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

test('Azul inline own artwork receives confirmed moves while browsing the factories', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); const send = await install(page);
  const own = page.locator('.az-personal-board .az-player-board'); await expect(own).toHaveCount(1);
  send('4_move_1');
  const action = fixtures['4_move_1'].view.azul.roomData.lastAction!;
  await expect(own.locator(`[data-azul-pattern-row="${action.row}"] .az-tile:not(.az-tile-blank)`)).toHaveCount(action.placed);
  await expect(page.locator('.az-source-panel')).toBeVisible(); await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  send('4_move_2'); await expect(page.locator(`[data-azul-player="${fixtures['4_move_2'].view.azul.roomData.currentPlayer}"]`)).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await own.scrollIntoViewIfNeeded(); await expect(own.getByRole('heading', { name: '你的作品' })).toBeInViewport();
  await expect(own.locator(`[data-azul-pattern-row="${action.row}"] .az-tile:not(.az-tile-blank)`)).toHaveCount(action.placed);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
