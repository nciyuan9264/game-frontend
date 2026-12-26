import { expect, test } from '@playwright/test';
import { previewPath, statePreviewPath } from '../src/features/dev-preview/config';

test.describe.configure({ mode: 'parallel' });
for (const game of ['catan', 'tickettoride', 'yinsh'] as const) {
  for (const [width, height] of [[390,844], [1440,900]]) {
    test(`${game}: SVG board press preserves coordinates ${width}`, async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      await page.goto(game === 'tickettoride' ? statePreviewPath(game, 'turn') : previewPath(game, 'ui-play', false));
      const svg = page.locator('[data-game-play-content] svg').filter({ has: page.locator('[role=button]') }).first();
      await expect(svg).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const control = svg.locator('[role=button]:not([aria-disabled=true])').first();
      await expect(control).toBeVisible();
      const before = await control.boundingBox();
      // SVG route groups can include separate segments, so activate their painted shape.
      const shape = control.locator(game === 'tickettoride' ? 'rect' : 'circle').first();
      const target = await shape.boundingBox() ?? before;
      await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 2);
      await page.mouse.down();
      await page.evaluate(() => new Promise<void>(resolve => {
        let left=8; const frame=()=>--left?requestAnimationFrame(frame):resolve(); requestAnimationFrame(frame);
      }));
      expect(await control.evaluate(e => e.matches(':active'))).toBe(true);
      const during = await control.boundingBox();
      expect(Math.abs(during!.x-before!.x)).toBeLessThan(.5);
      expect(Math.abs(during!.y-before!.y)).toBeLessThan(.5);
      expect(Math.abs(during!.width-before!.width)).toBeLessThan(.5);
      await page.screenshot({ path: info.outputPath(`${game}-pressed-${width}.png`) });
      await page.mouse.up();
    });
  }
}
