import { expect, test } from '@playwright/test';
import { statePreviewPath } from '../src/features/dev-preview/config';

for (const [width, height] of [[320, 568], [360, 800], [390, 844], [390, 640], [390, 641], [390, 760], [390, 761], [1440, 900], [2560, 1440]]) {
  test(`Catan allocates its board and actions at ${width}×${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const phase of ['setup_settlement', 'setup_road', 'action']) {
      await page.goto(statePreviewPath('catan', phase));
      await expect(page.locator('.ct-board')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const geometry = await page.evaluate(() => {
        const element = (selector: string) => document.querySelector<HTMLElement>(selector)!;
        const rect = (selector: string) => { const value = element(selector).getBoundingClientRect(); return { top: value.top, bottom: value.bottom, height: value.height }; };
        const content = element('.ct-play'), island = element('.ct-island');
        return { stage: rect('[data-game-match-stage]'), content: rect('.ct-play'), workspace: rect('.ct-workspace'), island: rect('.ct-island'), board: rect('.ct-board'), command: innerWidth < 768 ? rect('.ct-mobile-command') : undefined, rows: getComputedStyle(content).gridTemplateRows.split(' ').length, boardRegion: island.dataset.gameLayoutRegion, islandScroll: island.scrollHeight - island.clientHeight, pageHeight: document.documentElement.scrollHeight, pageWidth: document.documentElement.scrollWidth };
      });
      await testInfo.attach(`${phase}-geometry`, { body: JSON.stringify(geometry), contentType: 'application/json' });
      expect(geometry.rows).toBe(3);
      expect(geometry.boardRegion).toBe('board');
      expect(geometry.islandScroll).toBeLessThanOrEqual(1);
      expect(geometry.board.height).toBeGreaterThanOrEqual(width < 768 ? height <= 640 ? 150 : height <= 720 ? 200 : 250 : 300);
      expect(geometry.workspace.bottom).toBeGreaterThanOrEqual(geometry.content.bottom - 24);
      expect(geometry.pageHeight).toBeLessThanOrEqual(height + 1);
      expect(geometry.pageWidth).toBeLessThanOrEqual(width + 1);
      if (width < 768) {
        expect(geometry.command!.bottom).toBeLessThanOrEqual(height);
        expect(geometry.command!.top - geometry.board.bottom).toBeCloseTo(height <= 640 ? 10 : 14, 0);
      }
      if (phase !== 'action') {
        await page.getByRole('button', { name: '选择候选 A', exact: true }).click();
        const confirm = page.getByRole('button', { name: phase === 'setup_settlement' ? '确认放置村庄' : '确认放置道路', exact: true });
        await expect(confirm).toBeEnabled();
        await expect(confirm).toBeInViewport({ ratio: 1 });
        expect((await confirm.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      if (width === 390 && height === 844) await page.screenshot({ path: `../../height-fixed-${phase}-390.png` });
    }
    expect(errors).toEqual([]);
  });
}
