import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });
for (const viewport of [{ width: 320, height: 568 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Ticket to Ride ${viewport.width}: own card opens readonly tickets and focuses the map`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/__dev/game?game=tickettoride&scene=play&controls=0');
    const entry = page.getByRole('button', { name: /查看我的票夹/ });
    await expect(entry).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.tr-main-actions button')).toHaveCount(3);
    await expect(page.locator('.tr-main-actions').getByRole('button', { name: /票夹/ })).toHaveCount(0);
    const buttons = await page.locator('.tr-main-actions button').evaluateAll(nodes => nodes.map(node => {
      const box = node.getBoundingClientRect(); return { y: box.y, height: box.height, bottom: box.bottom };
    }));
    expect(buttons.every(box => Math.abs(box.y - buttons[0].y) < 1 && box.height >= 40 && box.bottom <= viewport.height)).toBe(true);
    if (viewport.width < 768) expect((await entry.boundingBox())!.height).toBe(64);
    await entry.click();
    const viewer = page.getByRole('dialog', { name: '我的票夹', exact: true });
    await expect(viewer).toBeVisible();
    await expect(viewer.getByRole('button', { name: /揭示|领取/ })).toHaveCount(0);
    await viewer.locator('.tr-ticket-card').first().click();
    await expect(viewer).toHaveCount(0);
    await expect(page.locator('.tr-map-city.tr-endpoint')).toHaveCount(2);
    await expect(page.getByRole('button', { name: '清除目的地规划', exact: true })).toBeVisible();
    await page.getByRole('button', { name: '清除目的地规划', exact: true }).click();
    await expect(page.locator('.tr-map-city.tr-endpoint')).toHaveCount(0);
    await page.getByRole('button', { name: '领取新票', exact: true }).click();
    const prompt = page.getByRole('dialog', { name: '领取新目的地票', exact: true });
    await expect(prompt).toBeVisible();
    await expect(prompt.locator('.tr-ticket-card')).toHaveCount(0);
    await expect(prompt.getByRole('button', { name: '揭示新票 · 至少保留 1 张', exact: true })).toBeEnabled();
  });
}

test('Ticket to Ride 320: returning from readonly tickets resumes the locked second draw', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/__dev/game?game=tickettoride&scene=draw&controls=0');
  await page.getByRole('button', { name: /查看我的票夹/ }).click();
  await expect(page.getByRole('dialog', { name: '我的票夹', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '关闭面板', exact: true }).click();
  const draw = page.getByRole('dialog', { name: '收集下一程的火车牌。', exact: true });
  await expect(draw).toBeVisible();
  await expect(draw.getByText('还可抽 1 张，第二张不能拿明牌机车。', { exact: true })).toBeVisible();
  await expect(page.locator('.tr-main-actions').getByRole('button', { name: '继续抽牌', exact: true })).toHaveCount(1);
});
