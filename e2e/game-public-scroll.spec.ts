import { test, expect } from '@playwright/test';
import { gameCatalog } from '../src/features/home/model/gameCatalog';
test.describe.configure({ mode: 'parallel' });

for (const game of gameCatalog) {
  test(`${game.key}: mobile ranking and guide scroll ownership`, async ({ page }) => {
    await page.route('**/platform/**', route => {
      const path = new URL(route.request().url()).pathname;
      const data = path.endsWith('/auth/profile')
        ? { user_id: 'tester', display_name: '测试玩家', roles: ['player'] }
        : path.endsWith('/auth/acquisition-survey') ? { completed: true, options: [] }
        : path.endsWith('/rankings') ? { gameType: game.key, entries: [0, 1, 2].map(index => ({
          userID: String(index), playerID: String(index), displayName: `玩家 ${index + 1}`, totalGames: 3,
          metric: { rank: { avgRank: 1 + index }, [game.key]: { wins: 2, winRate: .67 } },
        })) } : {};
      return route.fulfill({ json: { status_code: 200, message: 'ok', data } });
    });
    const sizes = game.key === 'acquire' ? [[390, 844], [320, 568], [768, 844], [1440, 900], [2560, 1440]] : [[390, 844], [320, 568]];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.goto(`/game/${game.key}/rankings`);
      const rankings = page.locator('[data-game-public-page="rankings"]');
      await expect(rankings).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(rankings.locator('[data-game-mobile-rank-list] > div').filter({ has: page.locator('strong[aria-label]') })).toHaveCount(3);
      // A short ranking must not reserve an extra viewport below its rows.
      const rankingSize = await rankings.evaluate(node => {
        const panel = node.querySelector('[data-game-mobile-rank-panel]')!;
        const hero = node.querySelector('[data-game-mobile-rank-hero]')!;
        return { height: node.clientHeight, scroll: node.scrollHeight,
          content: panel.getBoundingClientRect().height + hero.getBoundingClientRect().height
            + (parseFloat(getComputedStyle(node).rowGap) || 0) };
      });
      if (rankingSize.content <= rankingSize.height + 1) {
        expect(rankingSize.scroll).toBeLessThanOrEqual(rankingSize.height + 1);
      }
      await page.goto(`/game/${game.key}/guide`);
      const guide = page.locator('[data-game-public-page="guide"]');
      await expect(guide).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const panel = page.locator('[data-game-mobile-guide-panel]');
      const tabs = panel.getByRole('tablist');
      const actions = panel.locator('[data-game-guide-actions]');
      const bounds = await panel.boundingBox();
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(height - (width < 768 ? 65 : 0));
      expect(await panel.locator('[data-game-guide-hint]').count()).toBe(0);
      const beforeTabs = await tabs.boundingBox();
      const beforeActions = await actions.boundingBox();
      const copy = page.locator('[data-game-mobile-scroll-owner="guide"]');
      await copy.evaluate(node => node.scrollTop = node.scrollHeight);
      expect(await tabs.boundingBox()).toEqual(beforeTabs);
      expect(await actions.boundingBox()).toEqual(beforeActions);
      expect(await tabs.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
      await tabs.getByRole('tab').last().click();
      const afterTabs = await tabs.boundingBox();
      expect(afterTabs!.y).toBe(beforeTabs!.y);
      const geometry = await guide.evaluate(node => ({ client: node.clientHeight, scroll: node.scrollHeight }));
      expect(geometry.scroll).toBeLessThanOrEqual(geometry.client + 1);
    }
  });
}
