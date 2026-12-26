import { expect, test } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { previewPath } from '../src/features/dev-preview/config';
import { installCompositionGame } from './helpers/game-composition';

test.describe.configure({ mode: 'parallel' });
for (const [width, height] of [[320, 568], [390, 844], [1024, 768], [1440, 900]]) {
  for (const game of gameCatalog) {
    test(`${game.key}: one spacing owner at ${width}×${height}`, async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      if (process.env.PLAYWRIGHT_PRODUCTION === '1') {
        const transport = await installCompositionGame(page, game.key);
        transport.startPlay();
        await page.goto(`/game/${game.key}/match?roomID=${transport.roomID}`);
      } else {
        await page.goto(previewPath(game.key, 'ui-play', false));
      }
      await expect(page.locator('[data-game-play-content]')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const data = await page.evaluate(() => {
        const root = document.querySelector<HTMLElement>('[data-game-play-content]')!, viewport = document.querySelector('[data-game-match-viewport]')!;
        const topbar = viewport.querySelector('[data-game-match-topbar-row]')!.getBoundingClientRect(), content = root.getBoundingClientRect(), css = getComputedStyle(root);
        const layouts = [...root.querySelectorAll<HTMLElement>('[data-game-layout-root]')].filter(e => e.checkVisibility()).map(e => { const s = getComputedStyle(e); return { gap: s.rowGap, padding: s.padding, marginTop: s.marginTop, marginBottom: s.marginBottom }; });
        const wrappers = [...root.querySelectorAll<HTMLElement>('[data-game-match-body]')].filter(e => e.checkVisibility()).map(e => { const s = getComputedStyle(e); return { padding: s.padding, marginTop: s.marginTop, marginBottom: s.marginBottom }; });
        const surfaces = [...root.querySelectorAll<HTMLElement>('[data-game-match-surface]')].filter(e => e.checkVisibility()).map(e => getComputedStyle(e).padding);
        const docks = [...viewport.querySelectorAll<HTMLElement>(':scope > [data-game-match-actions] > *')].filter(e => e.checkVisibility()).map(e => { const s = getComputedStyle(e); return { position: s.position, inset: s.inset, paddingLeft: s.paddingLeft, paddingRight: s.paddingRight }; });
        const fixedActions: string[] = [];
        for (const button of root.querySelectorAll<HTMLButtonElement>('button')) {
          if (!button.checkVisibility() || !/确认|提交|掷|出价|部署|锁定/.test(button.textContent ?? '')) continue;
          for (let e: HTMLElement | null = button; e && e !== root; e = e.parentElement) {
            if (e instanceof HTMLDialogElement && e.open) break;
            if (getComputedStyle(e).position === 'fixed') { fixedActions.push(button.textContent?.trim() ?? ''); break; }
          }
        }
        return { gap: css.rowGap, gutter: css.paddingLeft, paddingRight: css.paddingRight, topGap: content.top - topbar.bottom, layouts, wrappers, surfaces, docks, fixedActions, documentHeight: document.documentElement.scrollHeight, documentWidth: document.documentElement.scrollWidth };
      });
      await info.attach('spacing.json', { body: JSON.stringify(data), contentType: 'application/json' });
      const gap = width < 768 ? height <= 640 ? 10 : 14 : 20;
      const gutter = width < 768 ? 14 : width < 1200 ? 22 : 32;
      expect(data.gap).toBe(`${gap}px`); expect(data.gutter).toBe(`${gutter}px`); expect(data.paddingRight).toBe(data.gutter);
      expect(data.topGap).toBeCloseTo(gap, 0);
      for (const layout of data.layouts) { expect(layout.gap).toBe(`${gap}px`); expect(layout.padding).toBe('0px'); expect(layout.marginTop).toBe('0px'); expect(layout.marginBottom).toBe('0px'); }
      for (const wrapper of data.wrappers) { expect(wrapper.padding).toBe('0px'); expect(wrapper.marginTop).toBe('0px'); expect(wrapper.marginBottom).toBe('0px'); }
      const surfacePadding = width < 768 ? height <= 640 ? 14 : 18 : 20;
      for (const padding of data.surfaces) expect(padding).toBe(`${surfacePadding}px`);
      for (const dock of data.docks) { expect(dock.position).toBe('static'); expect(dock.paddingLeft).toBe(`${gutter}px`); expect(dock.paddingRight).toBe(`${gutter}px`); }
      expect(data.fixedActions).toEqual([]);
      expect(data.documentHeight).toBeLessThanOrEqual(height + 1); expect(data.documentWidth).toBeLessThanOrEqual(width + 1);
      if (game.key === 'azul' && width === 390) await info.attach('azul.png', { body: await page.screenshot(), contentType: 'image/png' });
    });
  }
}
