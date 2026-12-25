import { expect, test } from '@playwright/test';
import { collectUiBaselineIssues, uiBaseline } from './helpers/ui-baseline';

test.describe.configure({ mode: 'parallel' });
test.use({ reducedMotion: 'reduce' });

for (const game of uiBaseline.games) for (const [width, height] of uiBaseline.viewports) {
  test(`UI baseline ${game} ${width}: geometry, scrollbars, inputs and icon rows`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
    for (const scene of ['lobby', 'guide', 'profile', 'room-ready', ...(game === 'acquire' ? [] : ['play']), 'result']) {
      await page.goto(`/__dev/game?game=${game}&scene=${scene}&controls=0`);
      await expect(page.locator('[data-game-shell]')).toBeVisible();
      const suffix = scene === 'guide' ? '/guide' : scene === 'profile' ? '/me' : scene === 'room-ready' || scene === 'play' || scene === 'result' ? '/match' : '';
      const path = game === 'acquire' && scene === 'result' ? '/__dev/acquire-result' : `/game/${game}${suffix}`;
      await expect.poll(() => new URL(page.url()).pathname).toBe(path);
      if (scene === 'result') await expect(page.locator('[data-game-final-result]')).toBeVisible();
      if (scene === 'play') await expect(page.locator(uiBaseline.gameplaySelectors[game])).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await collectUiBaselineIssues(page), `${game} ${scene}`).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}

for (const [width, height] of [[1440, 900], [390, 844], [320, 568]]) {
  test(`UI baseline TTR ${width}: themed payment selectors fit and Escape preserves the dialog`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/__dev/game?game=tickettoride&scene=play&controls=0');
    await page.getByRole('button', { name: '修建铁路', exact: true }).click();
    await page.locator('.tr-route-list button').filter({ hasText: '任一同色套组' }).first().click();
    const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
    await dialog.evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished)));
    await expect(page.locator('select')).toHaveCount(0);
    const select = page.getByRole('combobox', { name: '支付牌色', exact: true });
    await select.click();
    const menu = page.getByRole('listbox', { name: '支付牌色选项', exact: true });
    await expect(menu).toBeVisible();
    const box = await menu.boundingBox(), modal = await dialog.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(modal!.x);
    expect(box!.x + box!.width).toBeLessThanOrEqual(modal!.x + modal!.width + 1);
    expect(box!.y).toBeGreaterThanOrEqual(modal!.y);
    expect(box!.y + box!.height).toBeLessThanOrEqual(modal!.y + modal!.height + 1);
    await select.press('ArrowDown'); await select.press('Enter');
    await expect(menu).toHaveCount(0);
    await select.click(); await select.press('Escape');
    await expect(menu).toHaveCount(0); await expect(dialog).toBeVisible();
    await page.getByRole('combobox', { name: '使用万能机车', exact: true }).click();
    await page.getByRole('option').first().click();
    await expect(page.getByRole('listbox')).toHaveCount(0);
    expect(await collectUiBaselineIssues(page)).toEqual([]);
  });

  test(`UI baseline Yahtzee ${width}: seat selector changes through a themed menu`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/__dev/game?game=yahtzee&scene=lobby&controls=0');
    await page.getByRole('button', { name: '创建房间', exact: true }).click();
    const select = page.getByRole('combobox', { name: '房间席位', exact: true });
    await select.click(); await page.getByRole('option', { name: '单人挑战', exact: true }).click();
    await expect(select).toContainText('单人挑战');
    await select.click(); await select.press('End'); await select.press('Enter');
    await expect(select).toContainText('4 人骰桌');
    expect(await collectUiBaselineIssues(page)).toEqual([]);
  });

  test(`UI baseline TTR ${width}: hidden player and hand scrollbars preserve scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/__dev/game?game=tickettoride&scene=play&controls=0');
    await expect(page.locator('.tr-hand')).toBeVisible();
    for (const selector of ['.tr-players', '.tr-hand > div']) {
      const area = page.locator(selector);
      expect(await area.evaluate(node => getComputedStyle(node).scrollbarWidth)).toBe('none');
      if (width < 768) {
        const scroll = await area.evaluate(node => { node.scrollLeft = node.scrollWidth; return node.scrollLeft; });
        expect(scroll).toBeGreaterThan(0);
      }
    }
    if (width < 768) {
      await page.getByRole('button', { name: /查看我的票夹/ }).click();
      await expect(page.getByRole('dialog', { name: '我的票夹', exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: /揭示新票/ })).toHaveCount(0);
      expect(await collectUiBaselineIssues(page)).toEqual([]);
    }
  });
}

test('UI baseline rejects the three reported regressions', async ({ page }) => {
  await page.goto('/__dev/game?game=yahtzee&scene=lobby&controls=0');
  await expect(page.locator('[data-game-shell]')).toBeVisible();
  await page.evaluate(() => {
    const root = document.querySelector('[data-game-shell]')!;
    const select = document.createElement('select'); select.innerHTML = '<option>原生选择</option>'; root.append(select);
    const scroll = document.createElement('div'); scroll.style.cssText = 'display:block;width:100px;height:40px;overflow:auto;position:fixed;top:100px;left:0';
    scroll.style.setProperty('scrollbar-width', 'thin', 'important'); scroll.innerHTML = '<div style="height:200px;min-height:200px;flex:none">长内容</div>'; root.append(scroll);
    const label = document.createElement('span'); label.setAttribute('data-game-icon-label', ''); label.style.cssText = 'display:flex;align-items:center;gap:8px;position:fixed;top:200px;left:0';
    label.innerHTML = '<svg width="16" height="16" style="transform:translateY(8px)"></svg><span>图标错位</span>'; root.append(label);
    const avatar = document.createElement('span'); avatar.setAttribute('data-game-avatar', '');
    avatar.style.cssText = 'display:block;width:30px;height:50px;position:fixed;top:260px;left:0'; root.append(avatar);
  });
  const issues = await collectUiBaselineIssues(page);
  expect(issues).toContain('native-select'); expect(issues).toContain('visible-scrollbar'); expect(issues).toContain('icon-center');
  expect(issues).toContain('avatar-proportion');
});


test('UI baseline TTR 320: final board keeps ticket viewing and return reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/__dev/game?game=tickettoride&scene=result&controls=0');
  await page.getByRole('button', { name: '查看最终铁路图', exact: true }).click();
  await expect(page.getByRole('button', { name: /查看我的票夹/ })).toBeInViewport({ ratio: 1 });
  const returnButton = page.getByRole('button', { name: '返回结算', exact: true });
  await expect(returnButton).toBeInViewport({ ratio: 1 });
  await returnButton.click();
  await expect(page.locator('[data-game-final-result]')).toBeVisible();
});
