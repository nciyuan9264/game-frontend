import { test, expect, type Page } from '@playwright/test';
import { spawn, execFileSync, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const production = process.env.PLAYWRIGHT_PRODUCTION === '1';
let engine = process.env.HUNAO_TEST_ENGINE || '', child: ChildProcess | undefined, directory = '';
test.beforeAll(async () => {
  if (engine) return;
  directory = mkdtempSync(path.join(tmpdir(), 'gamebus-hunao-e2e-'));
  const binary = path.join(directory, 'preview'), env = { ...process.env, GOCACHE: '/tmp/gamebus-hunao-go-cache', HUNAO_PREVIEW_ADDR: '127.0.0.1:0' }; delete env.GOROOT;
  execFileSync('go', ['build', '-o', binary, './cmd/hunao-preview'], { cwd: path.resolve('../game-platform'), env });
  child = spawn(binary, [], { env });
  engine = await new Promise<string>((resolve, reject) => { const timer = setTimeout(() => reject(new Error('preview did not start')), 15000); child!.stdout!.on('data', chunk => { const match = String(chunk).match(/HUNAO_PREVIEW_WS=(\S+)/); if (match) { clearTimeout(timer); resolve(match[1]); } }); child!.once('exit', code => reject(new Error(`preview exited: ${code}`))); });
});
test.afterAll(() => { child?.kill(); if (directory) rmSync(directory, { recursive: true, force: true }); });
async function geometry(page: Page) {
  return page.evaluate(() => {
    const box = (selector: string) => { const rect = document.querySelector(selector)!.getBoundingClientRect(); return { top: rect.top, width: rect.width, height: rect.height, bottom: rect.bottom }; };
    return { board: box('[data-game-board-area]'), action: box('[data-game-board-actions]'), primary: box('[data-game-primary-action]'), document: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight } };
  });
}
async function stable(page: Page, baseline: Awaited<ReturnType<typeof geometry>>) {
  const current = await geometry(page);
  for (const key of ['board', 'action', 'primary'] as const) for (const field of ['top', 'width', 'height'] as const) expect(Math.abs(current[key][field] - baseline[key][field]), `${key}.${field}`).toBeLessThanOrEqual(1);
  expect(current.document.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(current.document.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  expect(current.primary.bottom).toBeLessThanOrEqual(page.viewportSize()!.height);
}
async function live(page: Page) {
  const now = new Date().toISOString();
  await page.route('**/pam-api/**', async route => {
    const pathname = new URL(route.request().url()).pathname;
    let data: unknown = {};
    if (pathname.endsWith('/auth/profile')) data = { user_id: 'preview-player', display_name: '预览玩家', email: 'player@gamebus.online', roles: ['player'], avatar: '' };
    else if (pathname.includes('acquisition-survey')) data = { completed: true, options: [] };
    else if (pathname.includes('/rooms/')) data = { roomID: 'PREVIEW-HUNAO', gameType: 'hunao', status: 'play', visibility: 'public', ownerUserID: 'preview-player', ownerPlayerID: 'preview-player', maxPlayers: 4, playerCount: 4, currentMatchID: 'preview-hunao-r1', currentMatchStatus: 'play', nextRoundNo: 2, createdAt: now, updatedAt: now, players: [{ userID: 'preview-player', playerID: 'preview-player', displayName: '预览玩家', seatIndex: 0, online: true, ai: false, ready: true }], metrics: { hunao: { progressCurrent: 0, progressTotal: 4 } }, turnTimeoutSeconds: 120 };
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status_code: 200, message: 'ok', data }) });
  });
  await page.addInitScript(({ engine }) => { const Socket = window.WebSocket; window.WebSocket = class extends Socket { constructor(_url: string | URL) { super(engine); } send(data: string | ArrayBufferLike | Blob | ArrayBufferView) { setTimeout(() => super.send(data), 180); } }; }, { engine });
  await page.goto('/game/hunao/match?roomID=PREVIEW-HUNAO');
  await expect(page.locator('.hn-athlete-choice').first()).toBeVisible();
}
for (const [width, height] of [[320, 568], [390, 844], [1024, 768], [1440, 900]]) {
  test(`live choices, pending and turn changes remain stable at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await live(page);
    const lineup = await geometry(page), card = page.locator('.hn-athlete-choice').first();
    await card.click(); await stable(page, lineup); await card.click(); await stable(page, lineup); await card.click();
    await page.getByRole('button', { name: '锁定出场', exact: true }).click();
    await expect(page.locator('[data-hunao-track]')).toBeVisible(); await page.evaluate(() => document.fonts.ready);
    const baseline = await geometry(page);
    const primary = page.locator('[data-game-primary-action] button');
    let commands = 0;
    for (let attempt = 0; attempt < 40 && commands < 5; attempt++) {
      await stable(page, baseline);
      const options = page.locator('.hn-decision-options button');
      if (await options.count()) { await options.first().click(); await stable(page, baseline); await options.first().click(); await stable(page, baseline); await options.first().click(); }
      if (await primary.isEnabled()) { await primary.click(); await expect(primary).toHaveAttribute('aria-busy', 'true'); await stable(page, baseline); commands++; await expect(primary).not.toHaveAttribute('aria-busy', 'true'); }
      else await page.waitForTimeout(300);
    }
    expect(commands).toBeGreaterThanOrEqual(3);
    await page.getByRole('button', { name: '玩法与选手', exact: true }).click(); await expect(page.locator('dialog')).toBeVisible(); await page.keyboard.press('Escape'); await stable(page, baseline);
    await page.locator('[data-hunao-track] button[data-position="1"]').click(); await expect(page.locator('dialog')).toBeVisible(); await page.keyboard.press('Escape'); await stable(page, baseline);
    expect(errors).toEqual([]);
    await testInfo.attach('geometry.json', { body: JSON.stringify(baseline), contentType: 'application/json' });
    await page.screenshot({ path: testInfo.outputPath('live.png') });
  });
}
for (const [width, height] of [[320, 568], [390, 844], [700, 844], [767, 844], [768, 844], [1440, 900], [2560, 1440]]) {
  test(`public geometry agrees with Acquire at ${width}×${height}`, async ({ page }) => {
    test.skip(production, 'readonly fixtures only exist in development');
    await page.setViewportSize({ width, height });
    const dimensions = [];
    for (const game of ['acquire', 'hunao']) { await page.goto(`/__dev/game?game=${game}&scene=lobby&controls=0`); await expect(page.locator('[data-game-lobby-hero]')).toBeVisible(); await page.evaluate(() => document.fonts.ready); dimensions.push(await page.evaluate(() => { const hero = document.querySelector('[data-game-lobby-hero]')!, h = hero.getBoundingClientRect(); return { height: h.height, radius: getComputedStyle(hero).borderRadius, header: document.querySelector('[data-game-shell-header]')!.getBoundingClientRect().height, font: getComputedStyle(hero.querySelector('h1')!).fontSize }; })); }
    expect(dimensions[1]).toEqual(dimensions[0]);
    await expect(page.locator('[data-game-lobby-hero] button')).toHaveCount(2);
  });
}
for (const state of ['draft', 'lineup', 'race-main', 'race-modify', 'race-reroll', 'race-start', 'race-ride', 'race-setup', 'race-copy', 'race-result', 'end']) {
  test(`real engine ${state} fits a short screen`, async ({ page }) => {
    test.skip(production, 'readonly fixtures only exist in development');
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(`/game/hunao/match?__preview=1&game=hunao&scene=ui-state&state=${state}&controls=0&roomID=PREVIEW-HUNAO`);
    await expect(page.locator(state === 'end' ? '[data-game-final-result]' : '[data-game-primary-action]')).toBeVisible();
    const documentSize = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }));
    expect(documentSize).toEqual({ width: 320, height: 568 });
    if (state !== 'end') { const box = await geometry(page); expect(box.primary.bottom).toBeLessThanOrEqual(568); expect(box.primary.height).toBeGreaterThanOrEqual(44); }
  });
}

test('height tiers, safe area and larger action text retain reachable confirmation', async ({ page }) => {
  test.skip(production, 'readonly fixtures only exist in development');
  for (const height of [640, 641, 760, 761]) {
    await page.setViewportSize({ width: 390, height });
    await page.goto('/game/hunao/match?__preview=1&game=hunao&scene=ui-state&state=race-copy&controls=0&roomID=PREVIEW-HUNAO');
    await expect(page.locator('[data-game-primary-action]')).toBeVisible();
    await page.locator('[data-game-play-content]').evaluate(node => (node as HTMLElement).style.setProperty('padding-bottom', 'calc(var(--game-match-section-gap) + 24px)', 'important'));
    await page.addStyleTag({ content: '.hn-play-content [data-game-action-body] p{font-size:28px}.hn-play-content [data-game-action-body] h2{font-size:36px}.hn-decision-options button{font-size:28px}' });
    const before = await geometry(page);
    const options = page.locator('.hn-decision-options button');
    await options.last().scrollIntoViewIfNeeded(); await options.last().click(); await stable(page, before);
    expect(before.primary.bottom).toBeLessThanOrEqual(height - 24);
    const owner = await page.locator('[data-game-action-body]').evaluate(node => getComputedStyle(node).overflowY);
    expect(owner).toBe('auto');
  }
});
