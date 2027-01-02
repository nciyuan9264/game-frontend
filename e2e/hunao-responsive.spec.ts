import { test, expect, type Page } from '@playwright/test';
import { spawn, execFileSync, type ChildProcess } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { GameSnapshot } from '../src/features/hunao/model/session';

const production = process.env.PLAYWRIGHT_PRODUCTION === '1';
// Each page has an independent engine session and unique artifacts.
test.describe.configure({ mode: 'parallel' });
let engine = process.env.HUNAO_TEST_ENGINE || '', child: ChildProcess | undefined, directory = '';
test.beforeAll(async () => {
  if (engine) return;
  directory = mkdtempSync(path.join(tmpdir(), 'gamebus-hunao-e2e-'));
  const binary = path.join(directory, 'preview'), env = { ...process.env, GOCACHE: '/tmp/gamebus-hunao-go-cache', HUNAO_PREVIEW_ADDR: '127.0.0.1:0' }; delete env.GOROOT;
  execFileSync('go', ['build', '-o', binary, './cmd/hunao-preview'], { cwd: path.resolve('../game-platform'), env });
  child = spawn(binary, [], { env });
  engine = await new Promise<string>((resolve, reject) => { const timer = setTimeout(() => reject(new Error('preview did not start')), 15000); child!.stdout!.on('data', chunk => { const match = String(chunk).match(/HUNAO_PREVIEW_WS=(\S+)/); if (match) { clearTimeout(timer); resolve(match[1]); } }); child!.once('exit', code => reject(new Error(`preview exited: ${code}`))); });
});
test.afterAll(() => {
  child?.kill(); child = undefined;
  if (directory) rmSync(directory, { recursive: true, force: true });
  directory = ''; engine = process.env.HUNAO_TEST_ENGINE || '';
});
async function geometry(page: Page) {
  return page.evaluate(() => {
    const box = (selector: string) => { const rect = document.querySelector(selector)!.getBoundingClientRect(); return { top: rect.top, width: rect.width, height: rect.height, bottom: rect.bottom }; };
    return { scene: document.querySelector('[data-hunao-scene]')?.getAttribute('data-hunao-scene'), board: box('[data-game-board-area]'), action: box('[data-game-board-actions]'), primary: box('[data-game-primary-action]'), tiles: [...document.querySelectorAll('.hn-track-tile')].map(node => { const r = node.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; }), document: { width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight } };
  });
}
async function stable(page: Page, baseline: Awaited<ReturnType<typeof geometry>>) {
  const current = await geometry(page);
  for (const key of ['board', 'action', 'primary'] as const) for (const field of (current.scene === 'race' ? ['width'] : ['top', 'width', 'height']) as ('top' | 'width' | 'height')[]) expect(Math.abs(current[key][field] - baseline[key][field]), `${key}.${field}`).toBeLessThanOrEqual(1);
  expect(current.document.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(current.document.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  expect(current.primary.bottom).toBeLessThanOrEqual(page.viewportSize()!.height);
  const board = await page.locator('[data-game-board-area]').boundingBox();
  if (current.scene === 'race') for (const [index, tile] of current.tiles.entries()) {
    expect(Math.abs(tile.width - baseline.tiles[index].width), `tile ${index + 1} width`).toBeLessThanOrEqual(1);
    expect(Math.abs(tile.height - baseline.tiles[index].height), `tile ${index + 1} height`).toBeLessThanOrEqual(1);
  }
  for (const tile of current.tiles) { expect(tile.left).toBeGreaterThanOrEqual(board!.x - 1); expect(tile.right).toBeLessThanOrEqual(board!.x + board!.width + 1); expect(tile.top).toBeGreaterThanOrEqual(board!.y - 1); expect(tile.bottom).toBeLessThanOrEqual(board!.y + board!.height + 1); expect(tile.width).toBeGreaterThanOrEqual(24); expect(tile.height).toBeGreaterThanOrEqual(24); }
}
async function live(page: Page, options: { players?: number; mode?: string; scene?: string; delay?: number; snapshot?: unknown } = {}) {
  const now = new Date().toISOString();
  await page.route('**/pam-api/**', async route => {
    const pathname = new URL(route.request().url()).pathname;
    let data: unknown = {};
    if (pathname.endsWith('/auth/profile')) data = { user_id: 'preview-player', display_name: '预览玩家', email: 'player@gamebus.online', roles: ['player'], avatar: '' };
    else if (pathname.includes('acquisition-survey')) data = { completed: true, options: [] };
    else if (pathname.includes('/rooms/')) data = { roomID: 'PREVIEW-HUNAO', gameType: 'hunao', status: options.scene ? 'match' : 'play', visibility: 'public', ownerUserID: 'preview-player', ownerPlayerID: 'preview-player', maxPlayers: 6, playerCount: options.players ?? 4, currentMatchID: 'preview-hunao-r1', currentMatchStatus: 'play', nextRoundNo: 2, createdAt: now, updatedAt: now, players: [{ userID: 'preview-player', playerID: 'preview-player', displayName: '预览玩家', seatIndex: 0, online: true, ai: false, ready: true }], metrics: { hunao: { progressCurrent: 0, progressTotal: 4 } }, turnTimeoutSeconds: 120 };
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status_code: 200, message: 'ok', data }) });
  });
  if (options.snapshot) await page.routeWebSocket(() => true, socket => socket.send(JSON.stringify(options.snapshot)));
  const target = new URL(engine);
  if (options.players) target.searchParams.set('players', String(options.players));
  if (options.mode) target.searchParams.set('mode', options.mode);
  if (options.scene) target.searchParams.set('scene', options.scene);
  await page.addInitScript(({ engine, delay }) => { const Socket = window.WebSocket; window.WebSocket = class extends Socket { constructor(_url: string | URL) { super(engine); } send(data: string | ArrayBufferLike | Blob | ArrayBufferView) { setTimeout(() => super.send(data), delay); } }; }, { engine: target.toString(), delay: options.delay ?? 180 });
  await page.goto('/game/hunao/match?roomID=PREVIEW-HUNAO');
  await expect(page.locator(options.snapshot ? '[data-game-play-content],[data-game-final-result]'  : options.scene ? '[data-game-room-actions]' : '.hn-athlete-choice').first()).toBeVisible();
}
for (const mode of ['draft', 'random']) {
  for (const [width, height, safeArea] of [[320, 568, 24], [390, 641, 24], [390, 844, 0], [1440, 900, 0]]) {
    test(`compact ${mode} selection dock stays aligned at ${width}×${height} safe=${safeArea}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height });
      await live(page, { players: 6, mode, delay: 650 });
      if (safeArea) await page.locator('[data-game-play-content]').evaluate((node, inset) => (node as HTMLElement).style.setProperty('padding-bottom', `calc(var(--game-match-section-gap) + ${inset}px)`, 'important'), safeArea);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('[data-hunao-selection-scene]')).toBeVisible();
      await expect(page.locator('.hn-selection-intro h1')).toHaveText(mode === 'draft' ? '挑一位怪队友。' : '这一次，谁来出场？');
      await expect(page.locator('.hn-selection-round')).toContainText('温和赛道 · Mild Mile');
      await expect(page.locator('.hn-match-status')).toHaveCount(0);
      const baseline = await geometry(page);
      if (width < 768) {
        const padding = await page.locator('[data-game-board-actions]').evaluate(node => { const frame = node.getBoundingClientRect(), primary = node.querySelector('[data-game-primary-action]')!.getBoundingClientRect(); return { top: primary.top - frame.top, bottom: frame.bottom - primary.bottom }; });
        expect(Math.abs(padding.top - padding.bottom)).toBeLessThanOrEqual(1);
        expect(baseline.action.height).toBeLessThanOrEqual(76);
        expect(baseline.primary.height).toBe(44);
        const row = await page.locator('.hn-selection-confirm').evaluate(node => {
          const outer = node.getBoundingClientRect(), status = node.querySelector('.hn-selection-status')!.getBoundingClientRect(), button = node.querySelector('button:not(.hn-selection-status)')!.getBoundingClientRect();
          return { top: outer.top, statusTop: status.top, buttonTop: button.top, right: button.right, left: status.left, statusRight: status.right, buttonLeft: button.left };
        });
        expect(Math.abs(row.statusTop - row.buttonTop)).toBeLessThanOrEqual(1);
        expect(row.statusRight).toBeLessThan(row.buttonLeft);
        expect(row.top - baseline.action.top).toBeLessThanOrEqual(28);
        expect(baseline.primary.bottom).toBeLessThanOrEqual(height - safeArea);
      }
      await page.locator('.hn-card-detail').last().scrollIntoViewIfNeeded(); await stable(page, baseline);
      const card = page.locator('.hn-athlete-choice:enabled').first(); await card.click();
      await expect(page.locator('.hn-selected-check')).toHaveCount(1); await stable(page, baseline);
      await page.getByRole('button', { name: '取消选择', exact: true }).click();
      await expect(page.locator('.hn-selected-check')).toHaveCount(0); await stable(page, baseline);
      await card.click(); await stable(page, baseline);
      const selected = page.locator('.hn-athlete-card[data-selected]');
      await selected.getByRole('button', { name: /能力$/ }).click(); await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape'); await stable(page, baseline);
      await page.screenshot({ path: testInfo.outputPath('selected.png') });
      const primary = page.getByRole('button', { name: mode === 'draft' ? '确认招募' : '锁定出场', exact: true });
      await primary.click(); await expect(primary).toHaveAttribute('aria-busy', 'true'); await stable(page, baseline);
      if (mode === 'draft') {
        await expect(primary).not.toHaveAttribute('aria-busy', 'true'); await stable(page, baseline);
      } else {
        await expect(page.locator('[data-hunao-track]')).toBeVisible();
        // Entering the race is a new domain stage; normal selection changes keep the previous frame stable.
        const race = await geometry(page); await stable(page, race);
      }
      await testInfo.attach('selection-geometry.json', { body: JSON.stringify(baseline), contentType: 'application/json' });
    });
  }
}
for (const [width, height] of [[320, 568], [390, 844], [1024, 768], [1440, 900]]) {
  test(`live choices remain reachable with a content-sized event dock at ${width}×${height}`, async ({ page }, testInfo) => {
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

for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`athlete artwork, ability and selection particles at ${width}×${height}`, async ({ page }, testInfo) => {
    test.skip(production, 'readonly draft fixtures only exist in development');
    await page.setViewportSize({ width, height });
    await page.goto('/game/hunao/match?__preview=1&game=hunao&scene=ui-state&state=draft&controls=0&roomID=PREVIEW-HUNAO');
    const card = page.locator('.hn-athlete-card').first();
    await expect(card.locator('.hn-athlete-art img')).toBeVisible();
    await expect(card.locator('.hn-athlete-kind')).not.toBeEmpty();
    await expect(card.locator('.hn-athlete-english')).not.toBeEmpty();
    await expect(card.locator('.hn-athlete-content p')).not.toBeEmpty();
    expect(await card.locator('.hn-athlete-content p').evaluate(n => parseFloat(getComputedStyle(n).fontSize))).toBeGreaterThanOrEqual(14);
    expect(await card.locator('.hn-card-detail').evaluate(n => n.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    const baseline = await geometry(page);
    await page.locator('.hn-athlete-choice:not([disabled])').first().click();
    await expect(page.locator('.hn-selected-check')).toBeVisible();
    await expect.poll(() => page.locator('.hn-particles').getAttribute('data-particles')).not.toBe('0');
    await stable(page, baseline);
    await page.screenshot({ path: testInfo.outputPath(`athlete-${width}.png`) });
  });
}

for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`real dice, continuous movement and effects at ${width}×${height}`, async ({ page }, testInfo) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      type Frame = { serial: number; lap: number; dice: { value: number; transform: string; front: number }[]; runners: Record<string, string>; particles: number };
      const host = window as typeof window & { __hunaoMotion: { frames: Frame[]; events: Record<string, { kind: string; dice: { value: number }[] }> } };
      const audit = host.__hunaoMotion = { frames: [] as Frame[], events: {} as Record<string, { kind: string; dice: { value: number }[] }> };
      const Socket = window.WebSocket;
      window.WebSocket = class extends Socket {
        constructor(url: string | URL) {
          super(url);
          this.addEventListener('message', message => {
            const raw = JSON.parse(String(message.data)), data = raw.view?.hunao?.roomData;
            for (const event of data?.activityLog ?? []) audit.events[`${data.lap}:${event.serial}`] = event;
          });
        }
      };
      const sample = () => {
        const track = document.querySelector<HTMLElement>('[data-hunao-track]');
        if (track && audit.frames.length < 5000) {
          const dice = [...document.querySelectorAll<HTMLElement>('.hn-die-cube')].map(cube => {
            const value = Number(cube.dataset.dieValue), transform = getComputedStyle(cube).transform;
            const face = cube.querySelector<HTMLElement>(`.hn-die-face-${value}`)!;
            return { value, transform, front: new DOMMatrix(transform).multiply(new DOMMatrix(getComputedStyle(face).transform)).m33 };
          });
          const lap = Number(document.querySelector('[data-game-match-topbar] strong')?.textContent?.match(/第 (\d+)/)?.[1] ?? 1) - 1;
          audit.frames.push({ serial: Number(track.dataset.presenting), lap, dice, runners: Object.fromEntries([...document.querySelectorAll<HTMLElement>('.hn-runner')].map(r => [r.dataset.runner!, getComputedStyle(r).transform])), particles: Number(document.querySelector<HTMLElement>('.hn-particles')?.dataset.particles ?? 0) });
        }
        requestAnimationFrame(sample);
      }; requestAnimationFrame(sample);
    });
    await live(page);
    await page.locator('.hn-athlete-choice:not([disabled])').first().click();
    await page.getByRole('button', { name: '锁定出场', exact: true }).click();
    await expect(page.locator('[data-hunao-track]')).toBeVisible();
    const baseline = await geometry(page), primary = page.locator('[data-game-primary-action] button');
    let commands = 0, captured = false;
    for (let i = 0; i < 110 && commands < 10; i++) {
      await stable(page, baseline);
      if (!captured && await page.locator('.hn-dice-stage').count()) { await page.waitForTimeout(180); await page.screenshot({ path: testInfo.outputPath(`dice-${width}.png`) }); captured = true; }
      const option = page.locator('.hn-decision-options button:not([disabled])').first();
      if (await option.count() && await option.getAttribute('aria-pressed') !== 'true') await option.click();
      if (await primary.isEnabled()) { await primary.click(); commands++; await page.waitForTimeout(900); }
      else await page.waitForTimeout(250);
    }
    const audit = await page.evaluate(() => (window as typeof window & { __hunaoMotion: { frames: { serial: number; lap: number; dice: { value: number; transform: string; front: number }[]; runners: Record<string, string>; particles: number }[]; events: Record<string, { kind: string; dice: { value: number }[] }> } }).__hunaoMotion);
    writeFileSync(testInfo.outputPath('motion.json'), JSON.stringify(audit));
    expect(commands).toBeGreaterThanOrEqual(3);
    const diceFrames = audit.frames.filter(frame => frame.dice.length);
    expect(diceFrames.length).toBeGreaterThan(3);
    expect(diceFrames.every(frame => frame.dice.length <= 2)).toBe(true);
    for (const frame of diceFrames) for (const die of frame.dice) expect(audit.events[`${frame.lap}:${frame.serial}`]?.dice.map(d => d.value)).toContain(die.value);
    expect(new Set(diceFrames.flatMap(frame => frame.dice.map(d => d.transform))).size).toBeGreaterThan(3);
    expect(diceFrames.some(frame => frame.dice.some(d => d.front > .98))).toBe(true);
    const moving = audit.frames.filter(frame => audit.events[`${frame.lap}:${frame.serial}`]?.kind === 'move');
    expect(new Set(moving.map(frame => `${frame.serial}:${JSON.stringify(frame.runners)}`)).size).toBeGreaterThan(new Set(moving.map(frame => frame.serial)).size + 3);
    expect(moving.some(frame => frame.particles > 0)).toBe(true);
    const skip = page.getByRole('button', { name: '跳过动画', exact: true });
    if (await skip.isEnabled()) await skip.click();
    await expect(page.locator('.hn-dice-stage')).toHaveCount(0);
    await stable(page, baseline);
  });
}

test('reduced motion keeps real decisions reachable and omits ornamental playback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await live(page);
  await page.locator('.hn-athlete-choice:not([disabled])').first().click();
  await expect(page.locator('.hn-particles')).toHaveAttribute('data-particles', '0');
  await page.getByRole('button', { name: '锁定出场', exact: true }).click();
  await expect(page.locator('[data-hunao-track]')).toBeVisible();
  const primary = page.locator('[data-game-primary-action] button');
  let commands = 0;
  for (let i = 0; i < 60 && commands < 3; i++) {
    await expect(page.locator('.hn-dice-stage')).toHaveCount(0);
    await expect(page.locator('.hn-particles')).toHaveAttribute('data-particles', '0');
    const option = page.locator('.hn-decision-options button:not([disabled])').first();
    if (await option.count() && await option.getAttribute('aria-pressed') !== 'true') await option.click();
    if (await primary.isEnabled()) { await primary.click(); commands++; await page.waitForTimeout(250); }
    else await page.waitForTimeout(250);
  }
  expect(commands).toBe(3);
});

test('a borrowed ability remains available in runner details with the original token', async ({ page }) => {
  test.skip(production, 'readonly borrowed-ability fixtures only exist in development');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/game/hunao/match?__preview=1&game=hunao&scene=ui-state&state=race-copy&controls=0&roomID=PREVIEW-HUNAO');
  await page.getByRole('button', { name: '玩法与选手', exact: true }).click();
  const row = page.locator('[data-racer-info="1"]');
  await expect(row.getByText('当前拥有：炼金术士 · 点石成跑', { exact: true })).toBeVisible();
  await expect(row.getByAltText('双胞胎', { exact: true })).toBeVisible();
  await row.getByRole('button', { name: '查看双胞胎当前能力', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '炼金术士', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog').getByText('点石成跑', { exact: true })).toBeVisible();
});

test('runner details keep the inspected players while the real race continues', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await live(page);
  await page.locator('.hn-athlete-choice:not([disabled])').first().click();
  await page.getByRole('button', { name: '锁定出场', exact: true }).click();
  await expect(page.locator('[data-hunao-track]')).toBeVisible();
  await page.getByRole('button', { name: '跳过开场', exact: true }).click();
  await page.getByRole('button', { name: /^起点 · / }).click();
  const dialog = page.getByRole('dialog', { name: '起点选手', exact: true });
  const rows = dialog.locator('[data-racer-info]'), count = await rows.count();
  expect(count).toBeGreaterThanOrEqual(2);
  await expect(dialog.getByText(/^[1-9]\d* 格 ·/).first()).toBeVisible();
  await expect(rows).toHaveCount(count);
  await expect(dialog).toBeVisible();
  const baseline = await geometry(page);
  await page.keyboard.press('Escape');
  await stable(page, baseline);
});

for (const [width, height] of [[320, 568], [390, 844]]) {
  test(`starting athletes occupy the first board cell without covering square 1 at ${width}×${height}`, async ({ page }) => {
    test.skip(production, 'readonly race fixtures only exist in development');
    await page.setViewportSize({ width, height });
    await page.goto('/game/hunao/match?__preview=1&game=hunao&scene=ui-state&state=race-main&controls=0&roomID=PREVIEW-HUNAO');
    await expect(page.locator('.hn-start-zone')).toBeVisible();
    const start = await page.locator('.hn-start-zone').boundingBox(), first = await page.locator('.hn-track-tile[data-position="1"]').boundingBox();
    const runner = await page.locator('.hn-runner[data-position="0"] .hn-runner-figure').first().boundingBox();
    expect(runner!.x + runner!.width).toBeLessThan(first!.x);
    expect(Math.abs(runner!.y + runner!.height / 2 - (start!.y + start!.height / 2))).toBeLessThanOrEqual(1);
    await stable(page, await geometry(page));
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
    const resultScene = state === 'end' || state === 'race-result';
    await expect(page.locator(resultScene ? '[data-game-final-result]' : '[data-game-primary-action]')).toBeVisible();
    const documentSize = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }));
    expect(documentSize).toEqual({ width: 320, height: 568 });
    if (!resultScene) { const box = await geometry(page); expect(box.primary.bottom).toBeLessThanOrEqual(568); expect(box.primary.height).toBeGreaterThanOrEqual(44); }
    else { await expect(page.locator('[data-game-final-result-actions]')).toBeInViewport(); }
  });
}

test('height tiers, safe area and larger action text retain reachable confirmation', async ({ page }) => {
  test.skip(production, 'readonly fixtures only exist in development');
  for (const height of [640, 641, 760, 761]) {
    await page.setViewportSize({ width: 390, height });
    await page.goto('/game/hunao/match?__preview=1&game=hunao&scene=ui-state&state=race-copy&controls=0&roomID=PREVIEW-HUNAO');
    await expect(page.locator('[data-game-primary-action]')).toBeVisible();
    await page.locator('[data-game-play-content]').evaluate(node => (node as HTMLElement).style.setProperty('padding-bottom', 'calc(var(--game-match-section-gap) + 24px)', 'important'));
    await page.addStyleTag({ content: '.hn-play-content [data-game-action-body] p{font-size:28px;line-height:1.5}.hn-play-content [data-game-action-body] h2{font-size:36px}.hn-decision-options button{font-size:28px}' });
    const before = await geometry(page);
    const options = page.locator('.hn-decision-options button');
    await options.last().scrollIntoViewIfNeeded(); await options.last().click(); await stable(page, before);
    expect(before.primary.bottom).toBeLessThanOrEqual(height - 24);
    const owner = await page.locator('[data-game-action-body]').evaluate(node => getComputedStyle(node).overflowY);
    expect(owner).toBe('auto');
  }
});

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`round result, score columns and newest-first event recap at ${width}×${height}`, async ({ page }, testInfo) => {
    test.skip(production, 'recorded result fixtures only exist in development');
    await page.setViewportSize({ width, height });
    await page.goto('/game/hunao/match?__preview=1&game=hunao&scene=ui-state&state=race-result&controls=0&roomID=PREVIEW-HUNAO');
    await expect(page.locator('.hn-round-result')).toBeVisible();
    const table = page.getByRole('table', { name: '本场名次与积分' });
    await expect(table).toBeVisible();
    expect(await table.locator('thead th').allTextContents()).toEqual(['选手', '01', '02', '03', '04', '总分']);
    expect(await table.locator('tbody tr').count()).toBeGreaterThanOrEqual(3);
    await expect(page.locator('[data-game-final-result-actions]')).toBeInViewport();
    expect(await page.locator('[data-game-final-result-heading]').evaluate(n => n.getBoundingClientRect().height)).toBe(width < 768 ? 57 : 72);
    expect(await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }))).toEqual({ width, height });
    await page.screenshot({ path: testInfo.outputPath('round-result.png') });
    await page.getByRole('button', { name: '本场回顾', exact: true }).click();
    const recap = page.getByRole('dialog', { name: '本场事件记录', exact: true });
    await expect(recap).toBeVisible();
    await expect(recap.locator('.hn-event-order')).toContainText('当前玩家 → 顺时针其他玩家 → 赛道格子');
    const serials = await recap.locator('[data-hunao-event]').evaluateAll(nodes => nodes.map(n => Number(n.getAttribute('data-hunao-event'))));
    expect(serials.length).toBeGreaterThan(1); expect(serials).toEqual([...serials].sort((a, b) => b - a));
    expect(await recap.locator('.hn-event-path').count()).toBeGreaterThan(0);
    await page.screenshot({ path: testInfo.outputPath('event-recap.png') });
    await page.keyboard.press('Escape'); await expect(recap).toBeHidden();
    await page.getByRole('button', { name: '回看本场赛道', exact: true }).click();
    await expect(page.locator('[data-hunao-track]')).toBeVisible();
    await expect(page.locator('.hn-track-player-rail .hn-player-strip')).not.toContainText('分');
    await page.getByRole('button', { name: '返回本场结算', exact: true }).click();
    await expect(table).toBeVisible();
  });
}

test('real round result and recap prepare the next secret lineup', async ({ page }, testInfo) => {
  test.setTimeout(180000);
  let frame: GameSnapshot | undefined;
  page.on('websocket', socket => socket.on('framereceived', ({ payload }) => {
    const packet = JSON.parse(String(payload));
    if (packet.type === 'ROOM_SYNC' && packet.view?.hunao && (!frame || packet.seq > frame.seq)) frame = { ...packet.view.hunao, seq: packet.seq, type: 'ROOM_SYNC' };
  }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await live(page, { players: 6 });
  await page.locator('.hn-athlete-choice:enabled').first().click();
  await page.getByRole('button', { name: '锁定出场', exact: true }).click();
  await expect(page.locator('[data-hunao-track]')).toBeVisible();
  const deadline = Date.now() + 150000;
  while (Date.now() < deadline && !await page.locator('.hn-round-result').count()) {
    const current = frame, seq = current?.seq;
    if (!current || current.roomData.currentPlayer !== current.playerId) { await page.waitForTimeout(120); continue; }
    try {
      const options = page.locator('.hn-decision-options button:enabled');
      if (await options.count() && await options.first().getAttribute('aria-pressed', { timeout: 1000 }) !== 'true') await options.first().click({ timeout: 1000 });
      const primary = page.locator('[data-game-primary-action] button');
      if (frame?.seq === seq && await primary.isVisible() && await primary.isEnabled({ timeout: 1000 }) && await primary.getAttribute('aria-busy', { timeout: 1000 }) !== 'true') await primary.click({ timeout: 1000 });
    } catch (error) {
      if (await page.locator('.hn-round-result').count()) break;
      // A new authoritative turn may disable or replace the button between checks.
      if (frame?.seq === seq) throw error;
    }
    await page.waitForTimeout(120);
  }
  await expect(page.locator('.hn-round-result')).toBeVisible();
  await expect(page.getByRole('table', { name: '本场名次与积分' }).locator('tbody tr')).toHaveCount(6);
  await page.screenshot({ path: testInfo.outputPath('real-round-result.png') });
  await page.getByRole('button', { name: '本场回顾', exact: true }).click();
  const recap = page.getByRole('dialog', { name: '本场事件记录', exact: true });
  await expect(recap).toBeVisible();
  expect(await recap.locator('[data-hunao-event]').count()).toBeGreaterThan(1);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '准备下一场', exact: true }).click();
  await expect(page.locator('[data-hunao-selection-scene]')).toBeVisible();
  await expect(page.locator('.hn-selection-intro h1')).toHaveText('这一次，谁来出场？');
  await expect(page.locator('.hn-athlete-kind').filter({ hasText: '已出场' })).toHaveCount(1);
});

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`room artwork, themed AI portraits and dialog close colors at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await live(page, { players: 6, scene: 'room-ready' });
    const artwork = page.locator('[data-hunao-room-artwork]');
    await expect(artwork).toBeVisible();
    await expect.poll(() => artwork.locator('img').evaluate(node => (node as HTMLImageElement).complete && (node as HTMLImageElement).naturalWidth > 0)).toBe(true);
    const media = await artwork.boundingBox(), seat = await page.locator('[data-game-mobile-room-seat]').first().boundingBox();
    expect(media!.y + media!.height).toBeLessThan(seat!.y);
    expect(media!.height).toBeGreaterThan(90);
    expect(await page.locator('[data-game-mobile-room-stage]').evaluate(node => getComputedStyle(node).backgroundImage)).toContain('radial-gradient');
    await expect(page.locator('[data-hunao-ai-portrait]')).toHaveCount(5);
    await expect.poll(() => page.locator('[data-hunao-ai-portrait] img').evaluateAll(nodes => nodes.every(node => (node as HTMLImageElement).complete && (node as HTMLImageElement).naturalWidth > 0))).toBe(true);
    const portraitFit = await page.locator('[data-hunao-ai-portrait]').evaluateAll(nodes => nodes.every(node => {
      const frame = node.closest('[data-game-avatar]')!.getBoundingClientRect(), art = node.querySelector('img')!.getBoundingClientRect();
      return Math.abs(frame.width - frame.height) <= 1 && art.width < frame.width && art.height < frame.height && getComputedStyle(node).backgroundColor !== 'rgba(0, 0, 0, 0)';
    }));
    expect(portraitFit).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('room-artwork.png') });
    const openers = [page.getByRole('button', { name: '赛程与组队', exact: true }), page.getByRole('button', { name: '房间设置', exact: true }), page.getByRole('button', { name: '邀请好友', exact: true }), page.getByRole('button', { name: '管理席位 2', exact: true }), page.locator('[data-game-room-actions] button')];
    for (const opener of openers) {
      await opener.click(); await page.mouse.move(0, 0);
      const dialog = page.getByRole('dialog'), close = dialog.getByRole('button', { name: '关闭面板', exact: true });
      await expect(dialog).toBeVisible();
      const colors = await close.evaluate(node => { const css = getComputedStyle(node); return { background: css.backgroundColor, text: css.color, width: node.getBoundingClientRect().width }; });
      expect(colors.background).toBe('rgb(237, 240, 220)'); expect(colors.text).toBe('rgb(82, 99, 76)'); expect(colors.width).toBeGreaterThanOrEqual(44);
      if (await dialog.locator('[data-game-room-start-players]').count()) {
        await expect(dialog.locator('[data-hunao-ai-portrait]')).toHaveCount(5);
        await page.screenshot({ path: testInfo.outputPath('start-portraits.png') });
      }
      if (width >= 768) { await close.hover(); await expect.poll(() => close.evaluate(node => getComputedStyle(node).backgroundColor)).toBe('rgb(227, 235, 200)'); }
      await close.click(); await expect(dialog).toBeHidden();
    }
  });
}

for (const [width, height, safeArea, players] of [[320, 568, 0, 6], [320, 568, 24, 6], [390, 641, 24, 6], [390, 844, 0, 6], [390, 844, 0, 4]]) {
  test(`prototype start, snake turns and detached finish at ${width}×${height} safe=${safeArea} players=${players}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await live(page, { players });
    if (safeArea) await page.locator('[data-game-play-content]').evaluate((node, inset) => (node as HTMLElement).style.setProperty('padding-bottom', `calc(var(--game-match-section-gap) + ${inset}px)`, 'important'), safeArea);
    await page.locator('.hn-athlete-choice:enabled').first().click();
    await page.getByRole('button', { name: '锁定出场', exact: true }).click();
    await expect(page.locator('.hn-track-start')).toBeVisible();
    await expect(page.getByLabel('本场选手亮相', { exact: true })).toBeHidden();
    const baseline = await geometry(page); await stable(page, baseline);
    const boxes = await page.locator('[data-hunao-track] button[data-position]').evaluateAll(nodes => Object.fromEntries(nodes.map(node => { const b = node.getBoundingClientRect(); return [node.getAttribute('data-position'), { x: b.x, y: b.y, width: b.width, height: b.height }]; })));
    expect(Object.keys(boxes)).toHaveLength(31);
    expect(boxes['0'].y).toBe(boxes['1'].y); expect(boxes['0'].x).toBeLessThan(boxes['1'].x);
    expect(boxes['5'].x).toBe(boxes['6'].x); expect(boxes['5'].y).toBeLessThan(boxes['6'].y);
    expect(boxes['11'].x).toBe(boxes['12'].x); expect(boxes['11'].y).toBeLessThan(boxes['12'].y);
    expect(boxes['29'].x).toBe(boxes['30'].x); expect(boxes['29'].y).toBeLessThan(boxes['30'].y);
    expect(boxes['0'].width).toBeGreaterThanOrEqual(24); expect(boxes['0'].height).toBeGreaterThanOrEqual(24);
    const surface = await page.locator('.hn-track-surface').boundingBox(), grid = await page.locator('.hn-track-grid').boundingBox();
    const legend = page.getByLabel('赛道玩家图例', { exact: true }); await expect(legend).toBeVisible();
    expect((await legend.boundingBox())!.y).toBeGreaterThanOrEqual(grid!.y + grid!.height);
    await expect(legend.locator('.hn-player-strip > button')).toHaveCount(players);
    if (height >= 761) {
      expect(surface!.width - grid!.width).toBeGreaterThanOrEqual(40);
      const gap = boxes['1'].x - boxes['0'].x - boxes['0'].width;
      expect(gap / boxes['0'].width).toBeGreaterThanOrEqual(.18); expect(gap / boxes['0'].width).toBeLessThanOrEqual(.26);
      expect(boxes['1'].width).toBeLessThanOrEqual(42.1);
      await expect(page.locator('.hn-track-caption')).toBeVisible();
      await page.getByRole('button', { name: '本场积分', exact: true }).click();
      const scores = page.getByRole('dialog'); await expect(scores.getByRole('heading', { name: '参赛者积分', exact: true })).toBeVisible();
      await expect(scores.locator('.hn-scores-dialog > div')).toHaveCount(players);
      await scores.getByRole('button', { name: '关闭面板', exact: true }).click(); await stable(page, baseline);
      if (players === 4) {
        const visible = await legend.locator('.hn-player-strip').evaluate(node => { const rail = node.getBoundingClientRect(); return [...node.querySelectorAll('button')].every(button => { const b = button.getBoundingClientRect(); return b.left >= rail.left - 1 && b.right <= rail.right + 1; }); });
        expect(visible).toBe(true);
      }
    }
    await page.locator('.hn-track-start').click();
    const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
    expect(await dialog.getByRole('button', { name: '关闭面板', exact: true }).evaluate(node => getComputedStyle(node).backgroundColor)).toBe('rgb(237, 240, 220)');
    await page.keyboard.press('Escape'); await stable(page, baseline);
    await page.screenshot({ path: testInfo.outputPath('prototype-track.png') });
  });
}

for (const [width, height] of [[320, 568], [390, 844]]) {
  test(`four-player start dialog uses balanced rows and matching avatar frames at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height }); await live(page, { players: 4, scene: 'room-ready' });
    await page.locator('[data-game-room-actions] button').click();
    const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
    const people = dialog.locator('[data-game-room-start-players] > span'); await expect(people).toHaveCount(4);
    const boxes = await people.evaluateAll(nodes => nodes.map(node => { const b = node.getBoundingClientRect(); return { x: b.x, y: b.y }; }));
    expect(boxes[0].y).toBe(boxes[1].y); expect(boxes[2].y).toBe(boxes[3].y); expect(boxes[0].x).toBe(boxes[2].x); expect(boxes[1].x).toBe(boxes[3].x); expect(boxes[2].y).toBeGreaterThan(boxes[0].y);
    const frames = await people.locator('[data-game-avatar]').evaluateAll(nodes => nodes.map(node => { const b = node.getBoundingClientRect(); return { width: b.width, height: b.height }; }));
    expect(frames).toEqual(Array.from({ length: 4 }, () => ({ width: 50, height: 50 })));
    await expect(dialog.locator('[data-hunao-ai-portrait]')).toHaveCount(3);
    await expect(dialog.getByRole('button', { name: '确认开局', exact: true })).toBeInViewport();
    await page.screenshot({ path: testInfo.outputPath('four-player-start.png') });
  });
}

for (const [width, height] of [[320, 568], [390, 641], [390, 760], [390, 844], [1440, 900]]) {
  test(`six-player reveal, track proportions and peer rail at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await live(page, { players: 6 });
    await page.locator('.hn-athlete-choice:enabled').first().click();
    await page.screenshot({ path: testInfo.outputPath('lineup.png') });
    await page.getByRole('button', { name: '锁定出场', exact: true }).click();
    const reveal = page.getByLabel('本场选手亮相', { exact: true });
    await expect(reveal).toBeVisible();
    await expect(reveal.locator('.hn-reveal-racer')).toHaveCount(6);
    await page.evaluate(() => document.fonts.ready);
    const baseline = await geometry(page);
    const introFits = await reveal.evaluate(reveal => { const box = reveal.getBoundingClientRect(); return [...reveal.querySelectorAll('.hn-reveal-content > h2,.hn-reveal-racer,.hn-reveal-count')].every(child => { const r = child.getBoundingClientRect(); return r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && r.left >= box.left - 1 && r.right <= box.right + 1; }); });
    expect(introFits).toBe(true);
    await stable(page, baseline);
    await page.screenshot({ path: testInfo.outputPath('reveal.png') });
    await expect.poll(() => page.evaluate(() => {
      const reveal = document.querySelector('.hn-race-reveal');
      if (!reveal || reveal.querySelector('.hn-reveal-count > b')?.textContent !== 'GO!') return false;
      const box = reveal.getBoundingClientRect(), count = reveal.querySelector('.hn-reveal-count')!.getBoundingClientRect();
      return count.top >= box.top - 1 && count.bottom <= box.bottom + 1 && Number(document.querySelector('.hn-particles')?.getAttribute('data-particles')) > 0;
    }), { intervals: [50] }).toBe(true);
    await expect(reveal).toBeHidden();
    const rail = page.locator('.hn-player-strip');
    await expect(rail.locator('button')).toHaveCount(6);
    const rows = await rail.locator('button').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
    expect(Math.max(...rows) - Math.min(...rows)).toBeLessThanOrEqual(1);
    await expect.poll(() => rail.evaluate(rail => { const current = rail.querySelector('[aria-current="true"]'); if (!current) return false; const a = current.getBoundingClientRect(), b = rail.getBoundingClientRect(); return a.left >= b.left - 1 && a.right <= b.right + 1; })).toBe(true);
    await expect(page.locator('.hn-match-status')).toHaveCount(0);
    const status = await page.locator('.hn-own-athlete').evaluate(node => { const outer = node.getBoundingClientRect(); return [...node.querySelectorAll('h3,.hn-own-eyebrow')].every(text => text.getBoundingClientRect().bottom <= outer.bottom && text.getBoundingClientRect().top >= outer.top); });
    expect(status).toBe(true);
    await stable(page, baseline);
    const proportions = await page.locator('.hn-track-tile').evaluateAll(tiles => tiles.map(tile => { const b = tile.getBoundingClientRect(); return b.width / b.height; }));
    expect(Math.max(...proportions)).toBeLessThan(1.3); expect(Math.min(...proportions)).toBeGreaterThan(.75);
    await page.screenshot({ path: testInfo.outputPath('track.png') });
    await rail.locator('button').first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('.hn-racer-detail-power')).toBeVisible();
    const readable = await dialog.locator('.hn-racer-detail-power').evaluate(node => node.getBoundingClientRect().width);
    expect(readable).toBeGreaterThan(width < 768 ? width - 70 : 300);
    await page.screenshot({ path: testInfo.outputPath('racer-detail.png') });
    expect(errors).toEqual([]);
  });

}

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`fixed six-seat creation, room extension gap and readable guide actions at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await live(page, { players: 6, scene: 'room-ready' });
    await expect(page.locator('[data-game-mobile-room-seat]')).toHaveCount(6);
    const gap = await page.evaluate(() => { const seats = [...document.querySelectorAll('[data-game-mobile-room-seat]')].map(node => node.getBoundingClientRect().bottom), extension = document.querySelector('[data-hunao-room-options]')!.getBoundingClientRect(); return extension.top - Math.max(...seats); });
    expect(gap).toBe(width < 768 ? 14 : 18);
    await page.screenshot({ path: testInfo.outputPath('room.png') });
    let payload: Record<string, unknown> | undefined;
    await page.route(/\/pam-api\/platform\/rooms(?:\?|$)/, async route => {
      if (route.request().method() === 'POST') { payload = route.request().postDataJSON(); await route.fulfill({ json: { status_code: 200, data: { roomID: 'PREVIEW-HUNAO', gameType: 'hunao', maxPlayers: 6, players: [], metrics: { hunao: { progressCurrent: 0, progressTotal: 4 } } } } }); }
      else await route.fulfill({ json: { status_code: 200, data: { rooms: [] } } });
    });
    await page.goto('/game/hunao');
    await page.getByRole('button', { name: '创建房间', exact: true }).click();
    await expect(page.getByRole('combobox', { name: '参赛席位', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: '创建并入座', exact: true }).click();
    await expect.poll(() => payload?.maxPlayers).toBe(6);
    await page.waitForURL(/roomID=PREVIEW-HUNAO/);
    await page.goto('/game/hunao/guide');
    const actions = page.locator('[data-game-guide-actions]');
    await expect(actions.getByRole('button')).toHaveCount(2);
    const fits = await actions.getByRole('button').evaluateAll(buttons => buttons.every(button => {
      const bounds = button.getBoundingClientRect(), walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT); let text = walker.nextNode();
      while (text) { if (text.textContent?.trim()) { const range = document.createRange(); range.selectNodeContents(text); const rect = range.getBoundingClientRect(); if (rect.left < bounds.left || rect.right > bounds.right) return false; } text = walker.nextNode(); } return true;
    }));
    expect(fits).toBe(true);
    await page.getByRole('button', { name: '36 名选手图鉴', exact: true }).scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: '36 名选手图鉴', exact: true }).click();
    await expect(page.getByRole('dialog', { name: '36 名选手图鉴', exact: true })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('catalog.png') });
  });
}

test('live recruitment shows entry, selection and authoritative recruit feedback', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const host = window as typeof window & { __hunaoDraftEntry: { opacity: number; transform: string }[] };
    const frames = host.__hunaoDraftEntry = [];
    const sample = () => { const card = document.querySelector('.hn-athlete-card'), art = card?.querySelector('.hn-athlete-art > img'); if (card && art && frames.length < 1000) frames.push({ opacity: Number(getComputedStyle(card).opacity), transform: getComputedStyle(art).transform }); requestAnimationFrame(sample); }; requestAnimationFrame(sample);
  });
  await live(page, { mode: 'draft' });
  await expect(page.getByRole('button', { name: '确认招募', exact: true })).toBeDisabled();
  await expect.poll(() => page.evaluate(() => (window as typeof window & { __hunaoDraftEntry: { opacity: number; transform: string }[] }).__hunaoDraftEntry.some(frame => frame.opacity > .99))).toBe(true);
  const frames = await page.evaluate(() => (window as typeof window & { __hunaoDraftEntry: { opacity: number; transform: string }[] }).__hunaoDraftEntry);
  expect(frames.some(frame => frame.opacity < .95)).toBe(true);
  expect(frames.some(frame => frame.opacity > .99)).toBe(true);
  expect(new Set(frames.map(frame => frame.transform)).size).toBeGreaterThan(3);
  const pick = page.locator('.hn-athlete-choice:enabled').first();
  await pick.click();
  await expect(page.locator('.hn-selected-check')).toBeVisible();
  await expect.poll(() => page.locator('.hn-particles').getAttribute('data-particles')).not.toBe('0');
  const baseline = await geometry(page);
  await page.screenshot({ path: testInfo.outputPath('draft-selected.png') });
  await page.getByRole('button', { name: '确认招募', exact: true }).click();
  await expect(page.locator('.hn-selected-check')).toHaveCount(0);
  await stable(page, baseline);
  await expect.poll(() => page.locator('.hn-particles').getAttribute('data-particles')).not.toBe('0');
});

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`fourth race final result keeps the score table, recap and single share at ${width}×${height}`, async ({ page }, testInfo) => {
    test.skip(production, 'recorded final fixtures only exist in development');
    const fixtures = JSON.parse(readFileSync(path.resolve('src/features/dev-preview/game-ui-states.json'), 'utf8'));
    const end = fixtures.hunao.find((entry: { key: string }) => entry.key === 'end').view.view.hunao;
    await page.setViewportSize({ width, height });
    await page.goto('/game/hunao/match?__preview=1&game=hunao&scene=ui-state&state=end&controls=0&roomID=PREVIEW-HUNAO');
    await expect(page.locator('.hn-final-result')).toBeVisible();
    const table = page.getByRole('table', { name: '最终名次与积分' });
    expect(await table.locator('thead th').allTextContents()).toEqual(['选手', '01', '02', '03', '04', '总分']);
    const ids = [...end.roomData.playerOrder].sort((a, b) => end.result.ranks[a] - end.result.ranks[b]);
    await expect(table.locator('tbody tr')).toHaveCount(ids.length);
    for (let index = 0; index < ids.length; index++) {
      const id = ids[index], cells = await table.locator('tbody tr').nth(index).locator('td').allTextContents();
      expect(cells).toEqual([...end.playerData[id].roundScores.map(String), String(end.result.scores[id])]);
    }
    await expect(page.getByRole('button', { name: '分享战绩', exact: true })).toHaveCount(1);
    await expect(page.locator('[data-game-final-result-action="restart"]')).toBeVisible();
    await expect(page.locator('[data-game-final-result-actions]')).toBeInViewport();
    expect(await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }))).toEqual({ width, height });
    await page.screenshot({ path: testInfo.outputPath('final-result.png') });
    await page.getByRole('button', { name: '本场回顾', exact: true }).click();
    const recap = page.getByRole('dialog', { name: '本场事件记录', exact: true });
    await expect(recap).toBeVisible();
    expect(await recap.locator('[data-hunao-event]').count()).toBeGreaterThan(1);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '回看最后一场赛道', exact: true }).click();
    await expect(page.locator('[data-hunao-track]')).toBeVisible();
    await expect(page.locator('.hn-track-player-rail .hn-player-strip')).not.toContainText('分');
    await page.getByRole('button', { name: '返回最终积分榜', exact: true }).click();
    await expect(table).toBeVisible();
  });
}

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`six-player final actions center and real recovery dock at ${width}×${height}`, async ({ page }, testInfo) => {
    const final = JSON.parse(readFileSync(path.resolve('src/features/hunao/testdata/final-six.json'), 'utf8'));
    await page.setViewportSize({ width, height });
    await live(page, { players: 6, snapshot: final });
    await expect(page.getByRole('table', { name: '最终名次与积分' }).locator('tbody tr')).toHaveCount(6);
    await expect(page.locator('[data-game-final-result-actions]')).toBeInViewport();
    const centered = await page.locator('.hn-final-actions').evaluate(node => {
      const frame = node.getBoundingClientRect(), button = node.querySelector('[data-game-final-result-action="restart"]')!.getBoundingClientRect();
      return Math.abs(frame.left + frame.width / 2 - button.left - button.width / 2);
    });
    expect(centered).toBeLessThanOrEqual(1);
    await page.getByRole('table').locator('tbody tr').last().scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath('six-player-final.png') });
    await page.getByRole('button', { name: '本场回顾', exact: true }).click();
    const recap = page.getByRole('dialog', { name: '本场事件记录', exact: true });
    await expect(recap).toBeVisible();
    await expect(recap).not.toContainText('所有位置已按本次移动同步更新');
    const titles = await recap.locator('[data-hunao-event] strong').allTextContents();
    expect(titles.some(title => /前进|后退|传送/.test(title))).toBe(true);
    expect(titles.some(title => / · 能力$/.test(title))).toBe(false);
    await page.keyboard.press('Escape');
    const recovery = JSON.parse(readFileSync(path.resolve('src/features/hunao/testdata/recover-six.json'), 'utf8'));
    await page.unrouteAll({ behavior: 'wait' });
    await live(page, { players: 6, snapshot: recovery });
    if (width < 768 && height <= 640) await expect(page.getByRole('region', { name: '我的本场选手' })).toBeHidden();
    else { await expect(page.getByRole('region', { name: '我的本场选手' })).toBeVisible(); await expect(page.locator('.hn-athlete-state')).toHaveText('已绊倒'); }
    await expect(page.locator('.hn-race-decision h2')).toHaveText('从绊倒中恢复');
    await expect(page.locator('.hn-decision-mark .lucide-dices')).toBeVisible();
    await expect(page.getByRole('button', { name: '恢复 / 跳过主移动', exact: true })).toBeEnabled();
    await stable(page, await geometry(page));
    await expect(page.locator('.hn-track-tile[data-position="30"] svg')).toHaveCount(0);
    if (width < 768) expect(await page.locator('.hn-start-label').evaluate(n => getComputedStyle(n).fontSize)).toBe('10px');
    if (width < 768 && height > 640) {
      const copy = await page.locator('.hn-track-footer').evaluate(node => { const title = node.querySelector('b')!, note = node.querySelector('span')!; return { delta: Math.abs(title.getBoundingClientRect().left - note.getBoundingClientRect().left), title: getComputedStyle(title).fontSize, note: getComputedStyle(note).fontSize }; });
      expect(copy).toEqual({ delta: 0, title: '13px', note: '11px' });
    }
    const controls = await page.locator('.hn-playback-controls button').evaluateAll(nodes => nodes.filter(n => n.getBoundingClientRect().width).map(n => { const a = n.getBoundingClientRect(), b = n.querySelector('svg')!.getBoundingClientRect(); return Math.max(Math.abs(a.x + a.width / 2 - b.x - b.width / 2), Math.abs(a.y + a.height / 2 - b.y - b.height / 2)); }));
    expect(controls.every(delta => delta <= 1)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath('recovery-dock.png') });
  });
}

test('empty event history leaves no placeholder text', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await live(page, { players: 6, mode: 'draft' });
  await page.getByRole('button', { name: '赛事记录', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '本场事件记录', exact: true });
  await expect(dialog).toBeVisible(); await expect(dialog.locator('.hn-event-order')).toBeVisible();
  await expect(dialog.locator('[data-hunao-event]')).toHaveCount(0);
  await expect(dialog).not.toContainText('本场尚未发生事件');
});

test('particle canvas is prepared before interaction and remains idle without effects', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.clearRect;
    (window as unknown as { hunaoIdleDraws: number }).hunaoIdleDraws = 0;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) { if (this.canvas instanceof HTMLCanvasElement && this.canvas.classList.contains('hn-particles')) (window as unknown as { hunaoIdleDraws: number }).hunaoIdleDraws++; return draw.apply(this, args); };
  });
  await live(page, { players: 6, mode: 'draft' });
  await expect(page.locator('.hn-particles')).toHaveAttribute('data-active', 'false');
  expect(await page.locator('.hn-particles').evaluate((node: HTMLCanvasElement) => node.width > 0 && node.height > 0)).toBe(true);
  await page.waitForTimeout(500);
  const before = await page.evaluate(() => (window as unknown as { hunaoIdleDraws: number }).hunaoIdleDraws);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as unknown as { hunaoIdleDraws: number }).hunaoIdleDraws)).toBe(before);
});

for (const [width, height] of [[320, 844], [390, 844], [1440, 900]]) {
  test(`borrowed athlete eyebrow stays on one line with consistent type at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const states = JSON.parse(readFileSync(path.resolve('src/features/dev-preview/game-ui-states.json'), 'utf8'));
    const recorded = states.hunao.find((entry: { key: string }) => entry.key === 'race-copy').view;
    // Inspect the existing Twin's borrowed ability from the recorded state; rules and scores are unchanged.
    const view = recorded.view.hunao, twin = view.roomData.race.racers.find((r: { borrowed?: string }) => r.borrowed);
    view.playerId = view.roomData.playerOrder[twin.player];
    await live(page, { snapshot: recorded });
    const eyebrow = page.locator('.hn-own-eyebrow');
    await expect(eyebrow.locator('.hn-ability-source')).toContainText('借用炼金术士');
    const type = await eyebrow.evaluate(node => {
      const source = node.querySelector('span')!, text = getComputedStyle(node), child = getComputedStyle(source);
      const centers = [...source.getClientRects()].filter(rect => rect.width > 0).map(rect => rect.top + rect.height / 2);
      return { whiteSpace: text.whiteSpace, equalType: text.fontSize === child.fontSize && text.fontFamily === child.fontFamily && text.lineHeight === child.lineHeight, singleLine: centers.length > 0 && Math.max(...centers) - Math.min(...centers) <= 4, height: node.getBoundingClientRect().height };
    });
    expect(type).toMatchObject({ whiteSpace: 'nowrap', equalType: true, singleLine: true });
    expect(type.height).toBeLessThanOrEqual(13);
    await page.screenshot({ path: testInfo.outputPath('borrowed-eyebrow.png') });
  });
}

test('event dock expands for distinct decisions without compressing any map cells', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const heights = [], grids = [];
  const recorded = JSON.parse(readFileSync(path.resolve('src/features/dev-preview/game-ui-states.json'), 'utf8')).hunao;
  for (const state of ['race-main', 'race-modify', 'race-copy']) {
    await page.unrouteAll({ behavior: 'wait' });
    await live(page, { snapshot: recorded.find((entry: { key: string }) => entry.key === state).view });
    await expect(page.locator('.hn-own-athlete')).toBeVisible(); await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => page.locator('[data-game-board-actions]').evaluate(n => n.getBoundingClientRect().height)).toBeGreaterThan(150);
    const measured = await geometry(page); await stable(page, measured); heights.push(Math.round(measured.action.height));
    grids.push(measured.tiles.map(tile => ({ width: tile.width, height: tile.height })));
    const style = await page.locator('.hn-tile-number').first().evaluate(n => ({ font: getComputedStyle(n).fontSize, background: getComputedStyle(n).backgroundColor }));
    expect(style).toEqual({ font: '11px', background: 'rgba(0, 0, 0, 0)' });
    const tag = await page.locator('.hn-track-title > span').first().evaluate(n => ({ font: getComputedStyle(n).fontSize, top: getComputedStyle(n).paddingTop }));
    expect(tag).toEqual({ font: '10px', top: '2px' });
    if (state === 'race-copy') {
      const options = page.locator('.hn-decision-options button'); await expect(options).toHaveCount(4);
      await options.last().scrollIntoViewIfNeeded(); await expect(options.last()).toBeInViewport(); await stable(page, measured);
      if (await options.first().isEnabled()) { await options.first().click(); await stable(page, measured); await options.last().click(); await stable(page, measured); }
    }
    await page.screenshot({ path: testInfo.outputPath(state + '.png') });
  }
  expect(new Set(heights).size).toBeGreaterThan(1);
  expect(grids.every(grid => grid.every((cell, index) => Math.abs(cell.width - grids[0][index].width) <= 1 && Math.abs(cell.height - grids[0][index].height) <= 1))).toBe(true);
});

for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`prototype road and every stacked player label stay visible at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const initial = JSON.parse(readFileSync(path.resolve('src/features/hunao/testdata/initial-race-six.json'), 'utf8'));
    await live(page, { snapshot: initial, players: 6 }); await expect(page.locator('[data-hunao-track]')).toBeVisible(); await page.evaluate(() => document.fonts.ready);
    const badges = page.locator('.hn-player-labels .hn-runner-badge');
    await expect(badges).toHaveCount(6); expect(await badges.allTextContents()).toEqual(['1', '2', '3', '4', '5', '6']);
    await expect(page.locator('.hn-runner .hn-runner-badge')).toHaveCount(0);
    const layers = await page.locator('.hn-player-labels').evaluate(node => ({ root: node.parentElement!.classList.contains('hn-track-grid'), label: Number(getComputedStyle(node).zIndex), figures: Number(getComputedStyle(node.parentElement!.querySelector('.hn-runner-layer')!).zIndex), numbers: Number(getComputedStyle(node.parentElement!.querySelector('.hn-tile-number')!).zIndex) }));
    expect(layers.root).toBe(true); expect(layers.label).toBeGreaterThan(layers.figures); expect(layers.label).toBeGreaterThan(layers.numbers);
    for (const badge of await badges.all()) await expect(badge).toBeVisible();
    const overlap = () => badges.evaluateAll(nodes => { const boxes = nodes.map(n => n.getBoundingClientRect()); return Math.max(0, ...boxes.flatMap((a, i) => boxes.slice(i + 1).map(b => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))))); });
    await expect.poll(overlap).toBeLessThanOrEqual(1);
    const board = await page.locator('[data-game-board-area]').boundingBox();
    for (const badge of await badges.all()) { const b = await badge.boundingBox(); expect(b!.x).toBeGreaterThanOrEqual(board!.x - 1); expect(b!.y).toBeGreaterThanOrEqual(board!.y - 1); expect(b!.x + b!.width).toBeLessThanOrEqual(board!.x + board!.width + 1); expect(b!.y + b!.height).toBeLessThanOrEqual(board!.y + board!.height + 1); }
    const ratio = await page.locator('.hn-track-road').evaluate(node => {
      const tile = node.parentElement!.querySelector('.hn-track-tile')!.getBoundingClientRect(), gap = parseFloat(getComputedStyle(node.parentElement!).gap), paths = node.querySelectorAll('path'), step = Math.min(tile.width, tile.height) + gap;
      return { outer: Number(paths[0].getAttribute('stroke-width')) / step, inner: Number(paths[1].getAttribute('stroke-width')) / step };
    });
    expect(ratio.outer).toBeCloseTo(width < 768 ? 59 / 57 : 65 / 60, 2); expect(ratio.inner).toBeCloseTo(width < 768 ? 53 / 57 : 59 / 60, 2);
    await stable(page, await geometry(page)); await page.screenshot({ path: testInfo.outputPath('six-player-labels.png') });
    const recovery = JSON.parse(readFileSync(path.resolve('src/features/hunao/testdata/recover-six.json'), 'utf8'));
    await page.unrouteAll({ behavior: 'wait' }); await live(page, { snapshot: recovery, players: 6 }); await expect(page.locator('.hn-player-labels')).toBeVisible();
    const racers = recovery.view.hunao.roomData.race.racers;
    for (const position of [...new Set<number>(racers.map((r: { pos: number }) => r.pos))]) {
      const members = racers.filter((r: { pos: number; eliminated: boolean }) => r.pos === position && !r.eliminated);
      if (members.length < 2) continue;
      const group = page.locator(`.hn-player-label[data-position="${position}"] .hn-runner-badge`);
      expect(await group.allTextContents()).toEqual(members.map((r: { player: number }) => String(r.player + 1)));
      for (const badge of await group.all()) await expect(badge).toBeVisible();
    }
    await stable(page, await geometry(page)); await page.screenshot({ path: testInfo.outputPath('pair-labels.png') });
  });
}
