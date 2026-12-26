import { test, expect } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { originalGameThemes } from '../src/features/game-core/ui/themes';
import { previewPath } from '../src/features/dev-preview/config';

test.describe.configure({ mode: 'parallel' });
test.use({ reducedMotion: 'reduce' });

for (const game of gameCatalog) for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
  test(`Room settings C ${game.key} ${width}: instant changes, copy and original theme`, async ({ page, context }) => {
    await page.setViewportSize({ width, height });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(previewPath(game.key, 'room-ready', false));
    await expect(page.locator('[data-game-room-page]')).toBeVisible();
    const trigger = page.getByRole('button', { name: '房间设置', exact: true });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: '房间设置', exact: true });
    const settings = dialog.locator('[data-game-room-settings]');
    await expect(settings).toBeVisible();
    await expect(dialog.getByRole('button', { name: /保存设置|取消/ })).toHaveCount(0);
    const control = settings.getByRole('switch', { name: '在大厅展示' });
    const initial = await control.getAttribute('aria-checked');
    const theme = originalGameThemes[game.key];
    const expected = width < 768 && 'mobile' in theme ? theme.mobile! : theme;
    const palette = await dialog.evaluate(element => {
      const css = getComputedStyle(element);
      return { accent: css.getPropertyValue('--game-ui-accent').trim(), text: css.getPropertyValue('--game-ui-text').trim() };
    });
    expect(palette).toEqual({ accent: expected.accent, text: expected.text });
    await control.click();
    await expect(control).toHaveAttribute('aria-checked', initial === 'true' ? 'false' : 'true');
    await expect(settings.getByRole('status')).toContainText('更改已生效');
    await expect(control).toBeEnabled();
    const box = await dialog.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(-1); expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    expect(box!.y).toBeGreaterThanOrEqual(-1); expect(box!.y + box!.height).toBeLessThanOrEqual(height + 1);
    if (width >= 768) expect(box!.width).toBeLessThanOrEqual(590);
    const metrics = await settings.evaluate(element => {
      const control = element.querySelector('[role="switch"]')!, track = control.querySelector('[data-checked]')!, code = element.querySelector('code')!;
      const a = control.getBoundingClientRect(), b = track.getBoundingClientRect();
      return { controlHeight: a.height, trackWidth: b.width, trackHeight: b.height, codeWidth: code.getBoundingClientRect().width, codeStyle: getComputedStyle(code).textOverflow, overflow: element.scrollWidth - element.clientWidth };
    });
    expect(metrics.controlHeight).toBeGreaterThanOrEqual(44); expect(metrics.trackWidth).toBe(50); expect(metrics.trackHeight).toBe(30);
    expect(metrics.codeWidth).toBeGreaterThan(0); expect(metrics.codeStyle).toBe('ellipsis'); expect(metrics.overflow).toBeLessThanOrEqual(1);
    const code = await settings.locator('code').getAttribute('title');
    await dialog.getByRole('button', { name: '复制房间号', exact: true }).click();
    await expect(dialog.getByRole('button', { name: '房间号已复制', exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
    const done = dialog.getByRole('button', { name: '完成', exact: true });
    expect((await done.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await page.screenshot({ path: test.info().outputPath(`settings-${game.key}-${width}.png`) });
    await done.click(); await expect(dialog).toHaveCount(0); await expect(trigger).toBeFocused();
    await trigger.click(); await expect(control).toHaveAttribute('aria-checked', initial === 'true' ? 'false' : 'true');
    await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); await expect(trigger).toBeFocused();
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

for (const [width, height] of [[320, 430], [767, 640], [768, 641], [2560, 1440]]) {
  for (const game of ['acquire', 'yahtzee', 'carcassonne'] as const) {
    test(`Room settings C ${game} ${width}x${height}: short, boundary and large screens`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(previewPath(game, 'room-ready', false));
      await page.getByRole('button', { name: '房间设置', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: '房间设置', exact: true });
      const control = dialog.getByRole('switch', { name: '在大厅展示' });
      await control.focus(); await control.press('Space');
      await expect(dialog.getByRole('status')).toContainText('更改已生效');
      const done = dialog.getByRole('button', { name: '完成', exact: true });
      await expect(done).toBeInViewport({ ratio: 1 });
      const before = await done.boundingBox();
      await dialog.locator('[data-game-dialog-body]').evaluate(element => { element.scrollTop = element.scrollHeight; });
      expect(await done.boundingBox()).toEqual(before);
      await page.screenshot({ path: test.info().outputPath(`settings-edge-${game}-${width}.png`) });
    });
  }
}

for (const game of ['acquire', 'yahtzee', 'carcassonne'] as const) {
  test(`Room settings C ${game}: 200% text keeps completion outside body scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(previewPath(game, 'room-ready', false));
    await page.getByRole('button', { name: '房间设置', exact: true }).click();
    await page.addStyleTag({ content: `
      [data-game-dialog-header] h2 { font-size:38px !important; }
      [data-game-room-settings] [role=switch] b { font-size:32px !important; }
      [data-game-room-settings] [role=switch] small, [data-game-room-settings] > div { font-size:24px !important; }
      [data-game-room-settings] code { font-size:26px !important; }
      [data-game-dialog-footer] > button { font-size:28px !important; }
    ` });
    const dialog = page.getByRole('dialog', { name: '房间设置' });
    const done = dialog.getByRole('button', { name: '完成', exact: true });
    await expect(done).toBeInViewport({ ratio: 1 });
    const before = await done.boundingBox();
    const body = dialog.locator('[data-game-dialog-body]');
    await body.evaluate(element => { element.scrollTop = element.scrollHeight; });
    expect(await done.boundingBox()).toEqual(before);
    await expect(dialog.getByRole('button', { name: '复制房间号', exact: true })).toBeInViewport({ ratio: 1 });
    expect(await body.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    await done.click(); await expect(dialog).toHaveCount(0);
  });
}

test('Room settings C copies a long complete room ID while displaying ellipsis', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(previewPath('acquire', 'lobby', false));
  const roomID = 'acquire_' + 'full_room_identifier_'.repeat(8);
  await page.evaluate(async roomID => {
    const React = (await import('/@id/react')).default;
    const dom = await import('/@id/react-dom/client');
    const createRoot = dom.createRoot ?? dom.default.createRoot;
    const { GameRoomSettingsDialog } = await import('/src/components/GameUI/GameRoomSettingsDialog/index.tsx');
    document.body.innerHTML = '<main id="settings-long-room"></main>';
    createRoot(document.querySelector('#settings-long-room')!).render(React.createElement(GameRoomSettingsDialog, {
      gameType: 'acquire', roomID, visibility: 'private', enabled: true,
      onVisibilityChange: () => false, onClose: () => {},
    }));
  }, roomID);
  const dialog = page.getByRole('dialog', { name: '房间设置' });
  const code = dialog.locator('code'); await expect(code).toHaveAttribute('title', roomID);
  expect(await code.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
  expect(await code.evaluate(element => getComputedStyle(element).textOverflow)).toBe('ellipsis');
  await dialog.getByRole('button', { name: '复制房间号' }).click();
  await expect(dialog.getByRole('button', { name: '房间号已复制' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(roomID);
});
