import { expect, type Page } from '@playwright/test';

// Quiet and standard results own a scrolling body and a separate action footer.
export async function expectContainedFinalResult(page: Page, actionCount: number) {
  const root = page.locator('[data-game-final-result]');
  const body = root.locator('[data-game-scroll-region]');
  const actions = root.locator('[data-game-final-result-actions]');
  await expect(root).toBeVisible();
  await expect(body).toHaveCSS('overflow-y', 'auto');
  await expect(actions.locator('button')).toHaveCount(actionCount);
  const viewport = page.viewportSize()!;
  const bounds = await root.boundingBox();
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(viewport.height + 1);
  const before = await actions.boundingBox();
  const region = await body.boundingBox();
  expect(region!.y + region!.height).toBeLessThanOrEqual(before!.y + 1);
  for (const button of await actions.locator('button').all()) {
    const rect = await button.boundingBox();
    expect(rect!.height).toBeGreaterThanOrEqual(44);
    expect(rect!.y + rect!.height).toBeLessThanOrEqual(viewport.height + 1);
  }
  await body.evaluate(element => { element.scrollTop = element.scrollHeight; });
  const after = await actions.boundingBox();
  for (const key of ['x', 'y', 'width', 'height'] as const) {
    expect(Math.abs(before![key] - after![key])).toBeLessThanOrEqual(1);
  }
  await body.evaluate(element => { element.scrollTop = 0; });
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
}
