import { test, expect, type Page } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { previewPath } from '../src/features/dev-preview/config';

// Mount the real components from Vite, without adding a product route or fixture API.
async function mountExamples(page: Page) {
  await page.goto(previewPath('yahtzee', 'lobby', false));
  await expect(page.locator('[data-game-lobby-hero]')).toBeVisible();
  await page.evaluate(async () => {
    const load = (path: string) => import(path);
    const dependencyURL = (file: string) => performance.getEntriesByType('resource')
      .map(entry => entry.name).find(url => url.includes(`/deps/${file}?`))!;
    const [reactModule, domModule, ui, context, avatar] = await Promise.all([
      load(dependencyURL('react.js')), load(dependencyURL('react-dom_client.js')),
      load('/src/components/GameUI/GameUI/index.ts'), load('/src/features/game-core/ui/context.tsx'),
      load('/src/components/GameUI/GameAvatar/index.tsx'),
    ]);
    const React = reactModule.default ?? reactModule;
    const ReactDOM = domModule.default ?? domModule;
    document.getElementById('root')!.hidden = true;
    const host = document.createElement('div'); document.body.append(host);
    const h = React.createElement;
    function Examples() {
      const [game, setGame] = React.useState('yahtzee');
      const [placement, setPlacement] = React.useState('');
      React.useEffect(() => {
        const listener = (event: Event) => setGame((event as CustomEvent).detail);
        window.addEventListener('game-ui-example', listener);
        return () => window.removeEventListener('game-ui-example', listener);
      }, []);
      const config = ui.gameUIRegistry[game];
      return h(context.GameUIProvider, { config }, h('div', {
        style: { height: '100dvh', overflowY: 'auto', background: config.theme.background, color: config.theme.text, padding: 14 },
      },
      h(ui.GameLoadingState, { gameType: game, title: '正在进入牌桌', status: '同步中' }),
      h('div', { style: { display: 'flex', width: 90 }, 'data-testid': 'avatar-row' },
        h(avatar.GameAvatar, { name: '很长的玩家名字', size: 40, renderFallback: () => '王' }),
        h('span', null, '很长的玩家名字')),
      h(ui.GameScrollRegion, { name: 'horizontal-cards', axis: 'x', style: { width: 220, marginTop: 12 } },
        h('div', { style: { display: 'flex', width: 1000, height: 44, gap: 12 } },
          ...Array.from({ length: 10 }, (_, index) => h('span', { key: index, style: { width: 88, flex: 'none' } }, `牌 ${index + 1}`)))),
      ...['center', 'bottom', 'locked'].map(value => h('button', {
        key: value, type: 'button', onClick: () => setPlacement(value), style: { minHeight: 44 },
      }, value)),
      placement && h(ui.ResponsiveDialog, {
        gameType: game, title: '可访问的游戏面板', placement: placement === 'locked' ? 'center' : placement,
        dismissible: placement !== 'locked', onClose: () => setPlacement(''),
        footer: h('button', { type: 'button', onClick: () => setPlacement('') }, '完成选择'),
      }, ...Array.from({ length: 50 }, (_, index) => h('p', { key: index }, `规则说明 ${index + 1}`)))));
    }
    ReactDOM.createRoot(host).render(h(Examples));
  });
  await expect(page.locator('[data-game-loading="yahtzee"]')).toBeVisible();
}

test('every game has readable loading text, circle padding and a nonstretching avatar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mountExamples(page);
  for (const game of gameCatalog) {
    await page.evaluate(key => window.dispatchEvent(new CustomEvent('game-ui-example', { detail: key })), game.key);
    const loading = page.locator(`[data-game-loading="${game.key}"]`);
    await expect(loading).toBeVisible();
    const contrast = await loading.evaluate(node => {
      const luminance = (color: string) => {
        const rgb = color.match(/[\d.]+/g)!.slice(0, 3).map(Number).map(value => {
          const channel = value / 255;
          return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
        });
        return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
      };
      const background = luminance(getComputedStyle(node).backgroundColor);
      return [...node.querySelectorAll('h2,p,small')].map(text => {
        const foreground = luminance(getComputedStyle(text).color);
        return (Math.max(background, foreground) + .05) / (Math.min(background, foreground) + .05);
      });
    });
    expect(contrast.every(ratio => ratio >= 4.5), game.key).toBe(true);
    const circle = await loading.locator('svg').evaluate(node => {
      const mark = node.parentElement!, rect = mark.getBoundingClientRect(), icon = node.getBoundingClientRect();
      return { width: rect.width, height: rect.height, padding: getComputedStyle(mark).padding,
        left: icon.left - rect.left, right: rect.right - icon.right };
    });
    expect(circle.width).toBe(circle.height);
    expect(circle.padding).toBe('12px');
    expect(Math.min(circle.left, circle.right)).toBeGreaterThanOrEqual(12);
  }
  const avatar = await page.getByTestId('avatar-row').locator('[data-game-avatar]').evaluate(node => {
    const bounds = node.getBoundingClientRect(); return { width: bounds.width, height: bounds.height, flex: getComputedStyle(node).flex };
  });
  expect(avatar).toEqual({ width: 40, height: 40, flex: '0 0 auto' });
  const cards = page.locator('[data-game-scroll-region="horizontal-cards"]');
  expect(await cards.evaluate(node => getComputedStyle(node).scrollbarWidth)).toBe('none');
  await cards.focus(); await page.keyboard.press('ArrowRight');
  await expect.poll(() => cards.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
});

for (const [width, height] of [[320, 568], [1440, 900]]) {
  test(`center/bottom dialog placement, scrolling and focus at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mountExamples(page);
    for (const placement of ['center', 'bottom']) {
      const opener = page.getByRole('button', { name: placement, exact: true });
      await opener.click();
      const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
      expect(await dialog.getByRole('button', { name: '关闭面板' }).evaluate(node => node.getBoundingClientRect().height)).toBe(44);
      expect(await dialog.evaluate(node => node.contains(document.activeElement))).toBe(true);
      const bounds = await dialog.boundingBox();
      expect(bounds!.y).toBeGreaterThanOrEqual(0);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(height + 1);
      if (placement === 'bottom') expect(Math.abs(bounds!.y + bounds!.height - height)).toBeLessThanOrEqual(1);
      else expect(Math.abs(bounds!.y - (height - bounds!.height) / 2)).toBeLessThanOrEqual(1);
      const done = dialog.getByRole('button', { name: '完成选择' });
      const before = await done.boundingBox();
      await dialog.locator('p').last().evaluate(node => node.parentElement!.scrollTop = node.parentElement!.scrollHeight);
      const after = await done.boundingBox();
      expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(.5);
      expect(after!.height).toBeGreaterThanOrEqual(44);
      expect(before!.y + before!.height).toBeLessThanOrEqual(height + 1);
      await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0);
      await expect(opener).toBeFocused();
    }
    await page.getByRole('button', { name: 'locked', exact: true }).click();
    await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('button', { name: '关闭面板' })).toHaveCount(0);
    await page.getByRole('button', { name: '完成选择' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}
