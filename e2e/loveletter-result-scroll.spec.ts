import { expect, test } from '@playwright/test';
import { ai, gameSnapshot, human, letterSession } from './fixtures/loveletter-scheme-c';

test.describe.configure({ mode: 'parallel' });
for (const phase of ['roundEnd', 'end']) for (const count of [3, 6]) {
  for (const [width, height] of [[320, 568], [390, 844], [390, 640], [1440, 900]]) {
    test(`${phase}: ${count} players can scroll to result actions at ${width}×${height}`, async ({ page, browserName, isMobile }, testInfo) => {
      await page.setViewportSize({ width, height });
      const snapshot = gameSnapshot(phase), data = snapshot.view.loveletter;
      for (let index = 2; index < count; index++) {
        const id = `peer-${index}`;
        data.roomData.players[id] = { ...ai, playerID: id, displayName: `同桌玩家 ${index}`, seatIndex: index };
        data.playerData[id] = { ...data.playerData[ai.playerID], alive: false };
        data.roomData.playerOrder.push(id);
      }
      const ids = data.roomData.playerOrder;
      const favors = Object.fromEntries(ids.map(id => [id, id === ai.playerID ? 2 : 0]));
      Object.assign(data.roomData, { roundResult: { winnerIDs: [ai.playerID], revealedHands: { [ai.playerID]: { cardID: 'spy-final', rank: 0 } }, favorsBefore: Object.fromEntries(ids.map(id => [id, 0])), favorsAfter: favors, reason: 'last_player' } });
      Object.assign(data, { result: { winnerIDs: [ai.playerID], favors, finalRanks: Object.fromEntries(ids.map((id, index) => [id, index + 1])) } });
      await page.route('**/pam-api/platform/auth/acquisition-survey*', route => route.fulfill({ json: { status_code: 200, data: { completed: true, options: [] } } }));
      const runtime = await letterSession(page);
      snapshot.seq++; runtime.send(snapshot);
      const result = page.locator('[data-game-final-result]');
      await expect(result).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const geometry = await result.evaluate(node => ({ height: node.clientHeight, scrollHeight: node.scrollHeight, bottom: node.getBoundingClientRect().bottom }));
      expect(geometry.bottom).toBeLessThanOrEqual(height + 1);
      const documentSize = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }));
      expect(documentSize.width).toBeLessThanOrEqual(width + 1);
      expect(documentSize.height).toBeLessThanOrEqual(height + 1);
      if (geometry.scrollHeight > geometry.height + 1) {
        await page.mouse.move(width / 2, Math.min(height / 2, geometry.bottom - 40));
        if (browserName === 'webkit' && isMobile) await result.evaluate(node => node.scrollBy(0, 400));
        else await page.mouse.wheel(0, 400);
        await expect.poll(() => result.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
      }
      const actions = result.locator('[data-game-final-result-actions]');
      await actions.scrollIntoViewIfNeeded();
      for (const button of await actions.locator('button:visible').all()) await expect(button).toBeInViewport();
      await page.screenshot({ path: testInfo.outputPath('result-actions.png') });
      const topBefore = await result.evaluate(node => node.scrollTop);
      await result.evaluate(node => node.scrollTop = 0);
      expect(await result.evaluate(node => node.scrollTop)).toBe(0);
      if (geometry.scrollHeight > geometry.height + 1) expect(topBefore).toBeGreaterThan(0);
      if (phase === 'roundEnd') {
        const next = actions.getByRole('button', { name: '下一轮，继续传信' });
        await next.scrollIntoViewIfNeeded(); await next.click();
        await expect.poll(() => runtime.commands.some(value => value.includes('game_next_round'))).toBe(true);
      } else {
        const review = actions.getByRole('button', { name: '查看终局牌桌' });
        await review.scrollIntoViewIfNeeded(); await review.click();
        await expect(page.getByTestId('loveletter-play')).toBeVisible();
      }
      expect(data.ownerID).toBe(human.playerID);
    });
  }
}
