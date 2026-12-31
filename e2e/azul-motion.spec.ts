import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import type { GameSnapshot } from '../src/features/azul/model/session';

type Packet = { roomID: string; matchID: string; seq: number; view: { azul: GameSnapshot } };
const packets = {
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-observer.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('./fixtures/azul-motion.json', import.meta.url), 'utf8')),
} as Record<string, Packet>;

async function install(page: Page, initial = '4_initial', origin = '') {
  await page.addInitScript(() => localStorage.setItem('azul-auto-observe', '1'));
  const p = packets[initial], v = p.view.azul;
  let socket: { send: (message: string) => void } | undefined;
  const sent: string[] = [];
  await page.route('**/pam-api/**', route => route.fulfill({ json: { status_code: 0, message: 'ok', data: route.request().url().includes('/auth/profile')
    ? { user_id: v.playerId, display_name: '你', avatar: '', roles: ['player'] }
    : { roomID: p.roomID, gameType: 'azul', ownerPlayerID: v.playerId, maxPlayers: 4, status: 'playing', visibility: 'private', currentMatchID: p.matchID, players: Object.values(v.roomData.players), metrics: { azul: { progressCurrent: 0, progressTotal: 0 } } } } }));
  await page.routeWebSocket(() => true, async ws => {
    socket = ws; ws.onMessage(message => sent.push(String(message)));
    await new Promise(resolve => setTimeout(resolve, 100)); ws.send(JSON.stringify(p));
  });
  await page.goto(`${origin}/game/azul/match?roomID=${p.roomID}`);
  await expect(page.locator('[data-game-match-topbar]')).toBeVisible();
  return { sent, send: (key: string, seq?: number) => socket!.send(JSON.stringify({ ...packets[key], seq: seq ?? packets[key].seq })) };
}

test('Azul prepares and reuses its canvas while steady flight frames avoid geometry reads', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const state = window as unknown as { azulContexts: number; azulFirstCanvas?: Element; azulTrackReads: boolean; azulGeometryReads: number };
    state.azulContexts = 0; state.azulTrackReads = false; state.azulGeometryReads = 0;
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...args: Parameters<typeof getContext>) {
      if (this.classList.contains('az-play-motion-canvas')) state.azulContexts++;
      return getContext.apply(this, args);
    } as typeof getContext;
    const rectangle = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      // Playwright's trace snapshots read the canvas too; count application work.
      if (state.azulTrackReads && (this.closest('.az-player-board') || this.matches('canvas[data-azul-motion]'))
        && !new Error().stack?.includes('Streamer.captureSnapshot')) state.azulGeometryReads++;
      return rectangle.call(this);
    };
  });
  const stream = await install(page);
  await expect.poll(() => page.evaluate(() => (window as unknown as { azulContexts: number }).azulContexts)).toBe(1);
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  stream.send('4_move_1'); const canvas = page.locator('canvas[data-azul-motion="take"]');
  await expect(canvas).toHaveAttribute('data-painted', 'true');
  await canvas.evaluate(node => { (window as unknown as { azulFirstCanvas: Element }).azulFirstCanvas = node; });
  await expect.poll(async () => Number(await canvas.getAttribute('data-elapsed'))).toBeGreaterThan(150);
  await page.evaluate(() => { (window as unknown as { azulTrackReads: boolean }).azulTrackReads = true; });
  await page.waitForTimeout(100);
  const reads = await page.evaluate(() => {
    const state = window as unknown as { azulTrackReads: boolean; azulGeometryReads: number };
    state.azulTrackReads = false; return state.azulGeometryReads;
  });
  expect(reads).toBe(0);
  await expect(canvas).toHaveCount(0);
  stream.send('4_move_2'); await expect(canvas).toHaveAttribute('data-painted', 'true');
  expect(await canvas.evaluate(node => node === (window as unknown as { azulFirstCanvas: Element }).azulFirstCanvas)).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { azulContexts: number }).azulContexts)).toBe(1);
  await expect(canvas).toHaveCount(0);
  await expect(page.locator('.az-motion-arriving')).toHaveCount(0);
});

for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Azul confirmed flight preserves table geometry at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    const stream = await install(page);
    await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).first().click();
    await page.getByRole('button', { name: '放入第 2 行', exact: true }).click();
    const confirm = page.getByRole('button', { name: '确认拿砖 · 第 2 行', exact: true });
    await expect(confirm).toBeEnabled(); await page.evaluate(() => document.fonts.ready);
    const frame = page.locator('.az-table-layout'), footer = page.locator('[data-game-board-actions]');
    const before = { frame: await frame.boundingBox(), footer: await footer.boundingBox() };
    await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
    await confirm.click();
    await expect.poll(() => stream.sent.filter(message => message.includes('game_take_tiles')).length).toBe(1);
    await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
    stream.send('4_move_1');
    const canvas = page.locator('canvas[data-azul-motion="take"]');
    await expect(canvas).toHaveAttribute('data-painted', 'true');
    expect(await canvas.evaluate(element => getComputedStyle(element).pointerEvents)).toBe('none');
    await expect.poll(async () => Number(await canvas.getAttribute('data-elapsed'))).toBeGreaterThan(160);
    await page.screenshot({ path: test.info().outputPath(`flight-${viewport.width}.png`) });
    expect(await frame.boundingBox()).toEqual(before.frame);
    expect(await footer.boundingBox()).toEqual(before.footer);
    await expect(canvas).toHaveCount(0);
    await expect(page.locator('.az-motion-arriving')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    stream.send('4_move_1', 100);
    await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
    stream.send('4_move_2', 101);
    await expect(page.locator('canvas[data-azul-motion="take"]')).toHaveAttribute('data-painted', 'true');
    const actor = packets['4_move_2'].view.azul.roomData.lastAction!.playerID;
    await expect(page.locator('[data-azul-viewed-player]')).toHaveAttribute('data-azul-viewed-player', actor);
    await page.locator('.az-player-strip > button').first().click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(errors).toEqual([]);
  });
}

test('Azul round walls use committed scores and cancel cleanly when the next round starts', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const stream = await install(page, '4_before_settlement');
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  stream.send('4_settled');
  await expect(page.getByRole('heading', { name: '轮末上墙' })).toBeVisible();
  const wall = page.locator('canvas[data-azul-motion="wall"]');
  await expect(wall).toHaveAttribute('data-painted', 'true');
  await expect.poll(async () => Number(await wall.getAttribute('data-elapsed'))).toBeGreaterThan(560);
  await page.screenshot({ path: test.info().outputPath('wall-score.png') });
  const points = packets['4_settled'].view.azul.roomData.roundResults['preview-player'];
  await expect(page.locator('.az-player-strip [data-azul-score-player="preview-player"]')).toContainText(String(points.after));
  stream.send('4_next_round');
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(page.locator('.az-motion-arriving')).toHaveCount(0);
});

test('Azul system and user reduced-motion settings bypass flight playback', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const stream = await install(page);
  stream.send('4_move_1'); await expect(page.getByRole('dialog')).toHaveCount(0);
  stream.send('4_move_2'); await expect(page.locator('.az-source-panel')).toBeVisible();
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(page.locator('[data-azul-motion-number]')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: '显示设置', exact: true }).click();
  await page.getByRole('checkbox', { name: '减少动效' }).check();
  await page.getByRole('button', { name: '关闭面板', exact: true }).click();
  stream.send('4_move_3', 100);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(page.locator('[data-azul-motion-number]')).toHaveCount(0);
});

test('Azul initial synchronization does not replay historical moves', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await install(page, '4_move_2');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
});

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Azul selected-table geometry stays stable across choices at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route('**/hm.baidu.com/**', route => route.abort());
    await install(page);
    await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
    await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).first().click();
    await page.evaluate(() => document.fonts.ready);
    const measure = async () => {
      return page.evaluate(() => {
        const result: Record<string, { x: number; y: number; width: number; height: number }> = {};
        for (const selector of ['.az-table-layout', '.az-player-strip', '.az-player-board', '.az-placement-summary', '.az-round-forecast', '.az-mobile-action', '.az-pattern-row']) {
          const node = document.querySelector<HTMLElement>(selector); if (!node || !node.getBoundingClientRect().width) continue;
          const { x, y, width, height } = node.getBoundingClientRect(); result[selector] = { x, y, width, height };
        }
        return result;
      });
    };
    const current = await measure(), samples = [];
    for (const name of ['放入第 2 行', '放入第 4 行', '全部放入地板行', '放入第 1 行']) {
      await page.getByRole('button', { name, exact: true }).click();
      const updated = await measure(); samples.push(updated);
      for (const [selector, before] of Object.entries(current)) for (const key of ['x', 'y', 'width', 'height'] as const) {
        expect(Math.abs(updated[selector][key] - before[key]), `${selector} ${key}`).toBeLessThanOrEqual(.5);
      }
    }
    await writeFile(test.info().outputPath('geometry-comparison.json'), JSON.stringify({ current, samples }, null, 2));
  });
}

test('Azul motion stays out of public pages and replay', async ({ page }) => {
  test.skip(process.env.PLAYWRIGHT_PRODUCTION === '1', 'Public preview routes are development only.');
  await page.setViewportSize({ width: 390, height: 844 });
  for (const scene of ['lobby', 'guide', 'profile']) {
    await page.goto(`/__dev/game?game=azul&scene=${scene}&controls=0`);
    await expect(page.locator('[data-game-public-page]')).toBeVisible();
    await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
    await expect(page.locator('[data-azul-motion-number]')).toHaveCount(0);
  }
  await page.goto('/__dev/game?game=azul&scene=ui-replay&controls=0');
  await expect(page.locator('.az-player-board')).toBeVisible();
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(page.locator('[data-azul-motion-number]')).toHaveCount(0);
  expect(await page.locator('.az-player-board .az-tile').first().evaluate(element => getComputedStyle(element).animationName)).toBe('none');
});

test('Azul resize and reduced motion reveal every hidden tile and cancel playback', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const stream = await install(page, '4_move_1');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  stream.send('4_move_2');
  await expect(page.locator('canvas[data-azul-motion]')).toHaveAttribute('data-painted', 'true');
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(page.locator('.az-motion-arriving')).toHaveCount(0);
  stream.send('4_move_3');
  await expect(page.locator('canvas[data-azul-motion]')).toHaveAttribute('data-painted', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(page.locator('.az-motion-arriving')).toHaveCount(0);
  await expect(page.locator('[data-azul-motion-number]')).toHaveCount(0);
});

test('Azul rules stay readable when opened during a confirmed flight', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const stream = await install(page);
  await page.getByRole('button', { name: '查看工坊 1', exact: true }).click();
  await page.getByRole('button', { name: '工坊 1 拿蓝砖', exact: true }).click();
  await page.getByRole('button', { name: '放入第 2 行', exact: true }).click();
  await page.getByRole('button', { name: '确认拿砖 · 第 2 行', exact: true }).click();
  stream.send('4_move_1');
  await expect(page.locator('canvas[data-azul-motion]')).toHaveAttribute('data-painted', 'true');
  await page.getByRole('button', { name: '玩法说明', exact: true }).click();
  const help = page.getByRole('dialog', { name: '对局玩法' });
  await expect(help).toBeVisible();
  await expect(page.locator('canvas[data-azul-motion]')).toHaveCount(0);
  await expect(help.locator('canvas')).toHaveCount(0);
  await expect(page.locator('.az-motion-arriving')).toHaveCount(0);
  await help.getByRole('button', { name: '下一步', exact: true }).click();
  await expect(help.getByRole('heading', { name: '只放进一条花纹行' })).toBeVisible();
});
