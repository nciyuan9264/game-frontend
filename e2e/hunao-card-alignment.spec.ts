import { test, expect, type Page } from '@playwright/test';

async function outerGeometry(page: Page) {
  return page.evaluate(() => Object.fromEntries(['[data-game-board-area]', '[data-game-board-actions]', '[data-game-primary-action]'].map(selector => {
    const rect = document.querySelector(selector)!.getBoundingClientRect();
    return [selector, { top: rect.top, width: rect.width, height: rect.height }];
  })));
}

for (const [width, height] of [[320, 568], [390, 844], [767, 844], [768, 844], [1440, 900], [2560, 1440]]) {
  test(`athlete cards align within each row at ${width}×${height}`, async ({ page }, testInfo) => {
    test.skip(process.env.PLAYWRIGHT_PRODUCTION === '1', 'readonly draft fixtures only exist in development');
    await page.setViewportSize({ width, height });
    await page.goto('/game/hunao/match?__preview=1&game=hunao&scene=ui-state&state=draft&controls=0&roomID=PREVIEW-HUNAO');
    await expect(page.locator('.hn-athlete-card').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.locator('.hn-athlete-art img').evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
    await page.waitForTimeout(650);
    const cards = await page.locator('.hn-card-grid .hn-athlete-card').evaluateAll(nodes => nodes.map(node => {
      const box = (selector: string) => { const rect = node.querySelector(selector)!.getBoundingClientRect(); return { top: rect.top, height: rect.height }; };
      return { top: node.getBoundingClientRect().top, art: box('.hn-athlete-art'), english: box('.hn-athlete-english'), detail: box('.hn-card-detail') };
    }));
    for (const card of cards) {
      expect(Math.abs(card.art.top - card.top - 1), 'artwork starts at card top').toBeLessThanOrEqual(1);
      const peer = cards.find(item => Math.abs(item.top - card.top) < 1)!;
      for (const section of ['art', 'english', 'detail'] as const) expect(Math.abs(card[section].top - peer[section].top), `${section} aligns within its row`).toBeLessThanOrEqual(1);
      expect(Math.abs(card.art.height - peer.art.height)).toBeLessThanOrEqual(1);
      expect(card.detail.height).toBeGreaterThanOrEqual(44);
    }
    const before = await outerGeometry(page);
    const choice = page.locator('.hn-athlete-choice:not([disabled])').first();
    for (let index = 0; index < 2; index++) {
      await choice.click();
      await expect(choice).toHaveAttribute('aria-pressed', String(index === 0));
      const after = await outerGeometry(page);
      for (const selector of Object.keys(before)) for (const key of ['top', 'width', 'height'] as const) expect(Math.abs(after[selector][key] - before[selector][key])).toBeLessThanOrEqual(1);
    }
    expect(await page.evaluate(() => ({ width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight }))).toEqual({ width, height });
    await testInfo.attach('card-geometry.json', { body: JSON.stringify(cards), contentType: 'application/json' });
    await page.screenshot({ path: testInfo.outputPath('cards.png') });
  });
}
