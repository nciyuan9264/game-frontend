import { test, expect } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
import { previewPath } from '../src/features/dev-preview/config';

// Each readonly fixture runs in its own page and transport.
test.describe.configure({ mode: 'parallel' });

test.describe.configure({ mode: 'parallel' });

// Every registered game uses a view produced by the actual backend plugin.
// This suite checks presentation; these readonly fixtures do not simulate rules.
const viewports = [[320, 568], [390, 844], [1440, 900], [2560, 1440]];
const selectedGames = process.env.GAME_UI_GAMES?.split(',');
const games = gameCatalog.filter(game => !selectedGames || selectedGames.includes(game.key));

for (const [width, height] of viewports) {
  for (const game of games) {
    test(`${game.key}: shared public and match geometry at ${width}×${height}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height });
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(previewPath(game.key, 'lobby', false));
      const hero = page.locator('[data-game-lobby-hero]');
      await expect(hero).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const publicGeometry = await page.evaluate(() => {
        const rect = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
        const hero = document.querySelector('[data-game-lobby-hero]')!;
        const nav = innerWidth < 768
          ? document.querySelector('[data-game-shell-mobile-navigation]')
          : document.querySelector('[data-game-shell] > aside > nav');
        return {
          header: rect('[data-game-shell-header]')?.height,
          hero: hero.getBoundingClientRect().height,
          title: getComputedStyle(hero.querySelector('h1')!).fontSize,
          navigation: [...(nav?.querySelectorAll('a') ?? [])].map(node => node.textContent?.trim()),
          actions: [...hero.querySelectorAll('button')].map(node => ({
            text: node.textContent?.trim(), height: node.getBoundingClientRect().height,
          })),
          width: document.documentElement.scrollWidth,
          height: document.documentElement.scrollHeight,
          redundantJoinCopy: document.body.textContent?.includes('输入完整房间号，找到朋友的桌'),
        };
      });
      expect(publicGeometry.header).toBe(width < 768 ? 57 : 72);
      expect(publicGeometry.navigation).toEqual(['大厅', '排行', '玩法', '我的']);
      expect(publicGeometry.title).toBe(width < 768 ? '26px' : '34px');
      expect(publicGeometry.hero).toBeGreaterThanOrEqual(width < 768 ? 220 : 252);
      expect(publicGeometry.hero).toBeLessThanOrEqual(width < 768 ? 235 : 252);
      expect(publicGeometry.actions).toHaveLength(2);
      expect(publicGeometry.actions[0].text).toContain('创建房间');
      expect(publicGeometry.actions[1].text).toContain('分享游戏');
      expect(publicGeometry.actions.every(action => action.height >= 44)).toBe(true);
      expect(publicGeometry.width).toBeLessThanOrEqual(width + 1);
      expect(publicGeometry.height).toBeLessThanOrEqual(height + 1);
      expect(publicGeometry.redundantJoinCopy).toBe(false);

      await page.goto(previewPath(game.key, 'ui-play', false));
      await expect(page.locator('[data-game-match-viewport]')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const matchGeometry = await page.evaluate(() => {
        const viewport = document.querySelector('[data-game-match-viewport]')!.getBoundingClientRect();
        const topbars = [...document.querySelectorAll('[data-game-match-topbar]')];
        const primaryControls = [...document.querySelectorAll<HTMLButtonElement>('[data-game-play-content] button')]
          .filter(node => node.checkVisibility() && node.getBoundingClientRect().height > 0
            && /^(确认|提交|结束|掷|再掷|选择目标)|落子/.test(node.textContent?.trim() ?? ''));
        const unreachable: string[] = [];
        for (const node of primaryControls) {
          const bounds = node.getBoundingClientRect();
          let visibleTop = 0, visibleBottom = innerHeight;
          let owner: HTMLElement | null = null;
          for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
            const overflow = getComputedStyle(ancestor).overflowY;
            if (/auto|scroll/.test(overflow) && ancestor.scrollHeight > ancestor.clientHeight + 1) {
              owner = ancestor; break;
            }
            if (/hidden|clip/.test(overflow)) {
              const box = ancestor.getBoundingClientRect();
              visibleTop = Math.max(visibleTop, box.top);
              visibleBottom = Math.min(visibleBottom, box.bottom);
            }
            // showModal places the dialog in the top layer, outside ancestor clipping.
            if (ancestor instanceof HTMLDialogElement && ancestor.open) break;
          }
          if (bounds.top >= visibleTop - 1 && bounds.bottom <= visibleBottom + 1) continue;
          // Only a bounded, named domain module can make an offscreen action reachable.
          const ownerBounds = owner?.getBoundingClientRect();
          if (owner && (owner.dataset.gameScrollRegion || owner.getAttribute('aria-label'))
            && ownerBounds && ownerBounds.top >= -1 && ownerBounds.bottom <= innerHeight + 1
            && !owner.hasAttribute('data-game-play-content')) continue;
          unreachable.push(node.textContent?.trim() ?? '');
        }
        return {
          width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight,
          bodyHeight: document.body.scrollHeight, viewport: { width: viewport.width, height: viewport.height, top: viewport.top },
          topbars: topbars.length, topbarHeight: topbars[0]?.getBoundingClientRect().height,
          duplicateHeader: [...document.querySelectorAll<HTMLElement>('[data-game-desktop-topbar], [data-game-shell-header]')]
            .some(node => node.checkVisibility() && node.getBoundingClientRect().height > 0),
          avatars: [...document.querySelectorAll('[data-game-avatar]')].map(node => {
            const { width, height } = node.getBoundingClientRect(); return Math.abs(width - height);
          }),
          unreachable,
        };
      });
      await testInfo.attach('geometry.json', { body: JSON.stringify({ publicGeometry, matchGeometry }, null, 2), contentType: 'application/json' });
      expect(matchGeometry.width).toBeLessThanOrEqual(width + 1);
      expect(matchGeometry.height).toBeLessThanOrEqual(height + 1);
      expect(matchGeometry.bodyHeight).toBeLessThanOrEqual(height + 1);
      expect(matchGeometry.viewport.width).toBeLessThanOrEqual(1700);
      expect(matchGeometry.viewport.height).toBeLessThanOrEqual(width < 768 ? height : Math.min(height, 1000));
      expect(matchGeometry.viewport.top).toBeGreaterThanOrEqual(0);
      expect(matchGeometry.topbars).toBe(1);
      expect(matchGeometry.topbarHeight).toBe(width < 768 ? 57 : 72);
      expect(matchGeometry.duplicateHeader).toBe(false);
      expect(matchGeometry.avatars.every(delta => delta < .1)).toBe(true);
      expect(matchGeometry.unreachable).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}

for (const width of [700, 767, 768]) {
  for (const game of games.filter(game => ['acquire', 'yahtzee', 'catan'].includes(game.key))) {
    test(`${game.key}: navigation and match topbar switch together at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(previewPath(game.key, 'lobby', false));
      await expect(page.locator('[data-game-lobby-hero]')).toBeVisible();
      expect(await page.locator('[data-game-shell-header]').evaluate(node => node.getBoundingClientRect().height))
        .toBe(width < 768 ? 57 : 72);
      await page.goto(previewPath(game.key, 'ui-play', false));
      await expect(page.locator('[data-game-match-topbar]')).toBeVisible();
      expect(await page.locator('[data-game-match-topbar]').evaluate(node => node.getBoundingClientRect().height))
        .toBe(width < 768 ? 57 : 72);
    });
  }
}
