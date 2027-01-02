import { expect, test, type Page } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { gameMusicTracks } from '../src/components/GameUI/GameAudio/musicTracks';
import { installCompositionGame } from './helpers/game-composition';

test.describe.configure({ mode: 'parallel' });
type MusicWindow = Window & { musicStreams: Array<{ audio: HTMLMediaElement; source: string }>; musicGains: GainNode[] };
async function trackStreams(page: Page) {
  await page.addInitScript(() => {
    const app = window as MusicWindow; app.musicStreams = []; app.musicGains = [];
    const contexts = new WeakSet<AudioContext>();
    const media = AudioContext.prototype.createMediaElementSource, gain = AudioContext.prototype.createGain;
    AudioContext.prototype.createMediaElementSource = function (element) { if (element.src.includes('/game-music/')) contexts.add(this); return media.call(this, element); };
    AudioContext.prototype.createGain = function () { const node = gain.call(this); if (contexts.has(this)) app.musicGains.push(node); return node; };
    const property = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'src', { ...property, set(value: string) {
      property.set!.call(this, value);
      if (value.includes('/game-music/') && !app.musicStreams.some(stream => stream.audio === this)) {
        app.musicStreams.push({ audio: this, source: value });
      }
    } });
  });
}
const streams = (page: Page) => page.evaluate(() => (window as MusicWindow).musicStreams.map(({ audio, source }) => ({
  source, paused: audio.paused, time: audio.currentTime, ready: audio.readyState, duration: audio.duration, loop: audio.loop,
})));
const stable = (before: { x: number; y: number; width: number; height: number }, after: typeof before) => {
  for (const key of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(before[key] - after[key]), key).toBeLessThanOrEqual(1);
};
const matchFrames = (page: Page, game: string) => page.evaluate(game => {
  const visible = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
    .find(node => node.checkVisibility() && node.getBoundingClientRect().height > 0);
  const board = visible(game === 'acquire' ? '[data-acquire-board]' : game === 'azul' ? '.az-player-board' : '.board-frame');
  const action = visible('[data-game-match-actions],[data-game-board-actions],[data-game-layout-region="actions"]')
    ?? visible('[data-acquire-primary-action]')?.parentElement;
  const rect = (node?: HTMLElement | null) => { if (!node) return undefined; const { x, y, width, height } = node.getBoundingClientRect(); return { x, y, width, height }; };
  return { board: rect(board), action: rect(action) };
}, game);

for (const [index, game] of gameCatalog.entries()) {
  test(`${game.key}: real music decodes and the shared controls work`, async ({ page }) => {
    await page.setViewportSize(index % 2 ? { width: 1440, height: 900 } : { width: 390, height: 844 });
    await trackStreams(page); await installCompositionGame(page, game.key);
    await page.goto(game.route);
    const hero = page.locator('[data-game-lobby-hero]'); await expect(hero).toBeVisible();
    const before = await hero.boundingBox();
    expect(await streams(page)).toHaveLength(0);
    const control = page.getByRole('button', { name: '音乐设置', exact: true });
    await expect(control).toBeVisible();
    const button = await control.boundingBox(); expect(button!.width).toBe(44); expect(button!.height).toBe(44);
    await control.click();
    const dialog = page.getByRole('dialog', { name: '背景音乐', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(gameMusicTracks.find(track => track.gameType === game.key)!.title);
    await expect.poll(async () => (await streams(page))[0]?.paused).toBe(false);
    await expect.poll(async () => (await streams(page))[0]?.ready).toBeGreaterThanOrEqual(2);
    expect((await streams(page))[0]).toMatchObject({ source: expect.stringContaining(`/${game.key}-v1.mp3`), loop: true });
    expect((await streams(page))[0].duration).toBeGreaterThan(100);
    await dialog.getByRole('button', { name: '暂停音乐', exact: true }).click();
    await expect.poll(async () => (await streams(page))[0]?.paused).toBe(true);
    await dialog.getByRole('slider', { name: '音乐音量' }).press('Home');
    await expect(dialog.locator('output')).toHaveText('0%');
    await expect.poll(() => page.evaluate(() => Math.abs((window as MusicWindow).musicGains.at(-1)!.gain.value))).toBeLessThan(0.001);
    await dialog.getByRole('button', { name: '播放音乐', exact: true }).click();
    await expect.poll(async () => (await streams(page))[0]?.paused).toBe(false);
    await dialog.getByRole('button', { name: '完成', exact: true }).click();
    await expect(dialog).toHaveCount(0); await expect(control).toBeFocused();
    stable(before!, (await hero.boundingBox())!);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

test('music continues on client navigation, changes game, and remembers mute', async ({ page }) => {
  await trackStreams(page); await installCompositionGame(page, 'acquire');
  await page.goto('/game/acquire'); await page.getByRole('button', { name: '音乐设置' }).click();
  await expect.poll(async () => (await streams(page))[0]?.time).toBeGreaterThan(0);
  await page.getByRole('button', { name: '完成', exact: true }).click();
  const before = (await streams(page))[0].time;
  await page.getByRole('link', { name: '玩法', exact: true }).click();
  await expect(page).toHaveURL(/\/game\/acquire\/guide/);
  expect(await streams(page)).toHaveLength(1);
  expect((await streams(page))[0].time).toBeGreaterThanOrEqual(before);
  await page.getByRole('link', { name: '返回游戏首页', exact: true }).click();
  await expect.poll(async () => (await streams(page))[0]?.paused).toBe(true);
  await page.getByRole('button', { name: '探索花砖物语', exact: true }).click();
  await page.getByRole('link', { name: '进入花砖物语大厅', exact: true }).click();
  await expect(page).toHaveURL(/\/game\/azul$/);
  await expect.poll(async () => (await streams(page)).length).toBe(2);
  await expect.poll(async () => (await streams(page))[1]?.paused).toBe(false);
  expect((await streams(page))[0].paused).toBe(true);
  await page.getByRole('button', { name: '音乐设置' }).click();
  await page.getByRole('button', { name: '暂停音乐', exact: true }).click();
  await page.reload(); await page.getByRole('button', { name: '音乐设置' }).click();
  await expect(page.getByRole('dialog')).toContainText('音乐已暂停');
  expect(await streams(page)).toHaveLength(0);
});

for (const game of ['acquire', 'azul', 'onitama']) for (const width of [320, 1440]) {
  test(`${game}: music settings keep the match frame stable at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await trackStreams(page);
    const fixture = await installCompositionGame(page, game); fixture.startPlay();
    await page.goto(`/game/${game}/match?roomID=${fixture.roomID}`);
    const viewport = page.locator('[data-game-match-viewport]'); await expect(viewport).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const before = await viewport.boundingBox();
    const beforeFrames = await matchFrames(page, game);
    expect(beforeFrames.board).toBeDefined(); expect(beforeFrames.action).toBeDefined();
    const direct = page.getByRole('button', { name: '音乐设置', exact: true }).filter({ visible: true });
    if (await direct.count()) await direct.first().click();
    else {
      // Acquire keeps its mobile information controls in the market module.
      if (game === 'acquire') await page.getByRole('button', { name: '股价速查', exact: true }).click();
      else await page.locator('[data-game-match-capability="rules"]').click();
      await page.getByRole('button', { name: '音乐设置', exact: true }).click();
    }
    const dialog = page.getByRole('dialog', { name: '背景音乐', exact: true }); await expect(dialog).toBeVisible();
    await expect.poll(async () => (await streams(page))[0]?.paused).toBe(false);
    await page.screenshot({ path: info.outputPath('music-settings.png') });
    await dialog.getByRole('button', { name: '暂停音乐', exact: true }).click();
    await dialog.getByRole('button', { name: '完成', exact: true }).click();
    stable(before!, (await viewport.boundingBox())!);
    const afterFrames = await matchFrames(page, game);
    stable(beforeFrames.board!, afterFrames.board!); stable(beforeFrames.action!, afterFrames.action!);
    await info.attach('music-frame-stability.json', { body: JSON.stringify({ before: beforeFrames, after: afterFrames }), contentType: 'application/json' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
  });
}

test('two tabs share preferences and only the active music owner plays', async ({ page, context }) => {
  await trackStreams(page); await installCompositionGame(page, 'acquire');
  await page.goto('/game/acquire'); await page.getByRole('button', { name: '音乐设置' }).click();
  await expect.poll(async () => (await streams(page))[0]?.paused).toBe(false);
  const second = await context.newPage(); await trackStreams(second); await installCompositionGame(second, 'azul');
  await second.goto('/game/azul'); await second.getByRole('button', { name: '音乐设置' }).click();
  await expect.poll(async () => (await streams(second))[0]?.paused).toBe(false);
  await expect.poll(async () => (await streams(page))[0]?.paused).toBe(true);
  await second.getByRole('button', { name: '暂停音乐', exact: true }).click();
  await expect.poll(async () => (await streams(second))[0]?.paused).toBe(true);
  await expect(page.getByRole('dialog')).toContainText('音乐已暂停');
  await second.close();
});

test('a failed music request has a working retry without blocking the game', async ({ page }) => {
  await trackStreams(page); await installCompositionGame(page, 'acquire');
  let fail = true;
  await page.route('**/game-music/**', route => fail ? route.fulfill({ status: 404, body: 'missing' }) : route.continue());
  await page.goto('/game/acquire'); await page.getByRole('button', { name: '音乐设置' }).click();
  await expect(page.getByRole('dialog')).toContainText('音乐暂时无法播放');
  fail = false; await page.getByRole('button', { name: '重新播放', exact: true }).click();
  await expect.poll(async () => (await streams(page))[0]?.paused).toBe(false);
  await page.getByRole('button', { name: '完成', exact: true }).click();
  await expect(page.locator('[data-game-lobby-hero]')).toBeVisible();
});
